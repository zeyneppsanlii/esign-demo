import { readFileSync } from 'node:fs';

const FROM = 'FROM ';
const USER = 'USER ';
const COPY = 'COPY ';
const ADD = 'ADD ';
const HEALTHCHECK = 'HEALTHCHECK ';
const CMD = 'CMD ';
const RUN = 'RUN ';
const COMMENT = '#';
const MULTI_STAGE_MIN_STAGES = 2;
const NON_ROOT_USER = 'node';

function meaningfulLines(path: string): string[] {
  return readFileSync(path, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith(COMMENT));
}

const instructions = meaningfulLines('Dockerfile');
const ignored = meaningfulLines('.dockerignore').map((line) => line.replace(/\/$/, ''));
const nodeMajor = readFileSync('.nvmrc', 'utf8').trim();

function finalStage(): string[] {
  const lastFrom = instructions.map((line) => line.startsWith(FROM)).lastIndexOf(true);
  return instructions.slice(lastFrom);
}

describe('Docker image rules', () => {
  it.each([
    '.env',
    '.git',
    'node_modules',
    'certs',
    'samples',
    'dss-validator',
    'tests',
    '*.pem',
    '*.key',
    '*.p12',
    '*.pfx',
  ])('keeps %s out of the build context', (entry) => {
    expect(ignored).toContain(entry);
  });

  it('uses the Node major from .nvmrc, with a pinned tag, in every stage', () => {
    const images = instructions
      .filter((line) => line.startsWith(FROM))
      .map((line) => line.slice(FROM.length).split(' ')[0])
      .filter((image) => image !== 'build');
    expect(images.length).toBeGreaterThanOrEqual(MULTI_STAGE_MIN_STAGES);
    expect(images.every((image) => image === `node:${nodeMajor}-slim`)).toBe(true);
  });

  it('never copies secrets or sample files into the image', () => {
    const copies = instructions.filter((line) => line.startsWith(COPY) || line.startsWith(ADD));
    expect(copies.length).toBeGreaterThan(0);
    for (const line of copies) {
      expect(line).not.toMatch(/\.env|\.pem|\.key|\.p12|\.pfx|certs|samples/);
    }
  });

  it('runs as a non-root user in the final stage', () => {
    const users = finalStage().filter((line) => line.startsWith(USER));
    expect(users.at(-1)).toBe(`${USER}${NON_ROOT_USER}`);
  });

  it('installs only production dependencies without running scripts in the final stage', () => {
    const installs = finalStage().filter((line) => line.startsWith(RUN) && line.includes('npm ci'));
    expect(installs).toHaveLength(1);
    expect(installs[0]).toContain('--omit=dev');
    expect(installs[0]).toContain('--ignore-scripts');
  });

  it('checks /health and starts the built API', () => {
    const stage = finalStage();
    expect(stage.some((line) => line.startsWith(HEALTHCHECK) && line.includes('/health'))).toBe(
      true,
    );
    expect(stage.some((line) => line.startsWith(CMD) && line.includes('dist/api/server.js'))).toBe(
      true,
    );
  });
});

describe('package managers in the images that run', () => {
  const removal = 'RUN rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx';

  it('are removed from the API image after installing', () => {
    const stage = finalStage();
    const removed = stage.findIndex((line) => line.startsWith(removal));
    expect(removed).toBeGreaterThan(stage.findIndex((line) => line.includes('npm ci')));
  });

  it('are removed from the migration image, which calls Prisma directly', () => {
    const dockerfile = instructions.join('\n');
    const [, migrate = ''] = /FROM build AS migrate\n([\s\S]*?)\nFROM /.exec(dockerfile) ?? [];
    expect(migrate).toContain(removal);
    expect(migrate).toContain('CMD ["node_modules/.bin/prisma", "migrate", "deploy"]');
  });
});

describe('upload folder in the image', () => {
  it('belongs to the unprivileged user and is closed to others', () => {
    const stage = finalStage().join('\n');
    expect(stage).toContain('install -d -o node -g node -m 700 /data/uploads');
  });
});

describe('runtime image dependencies', () => {
  it('leaves the Prisma command line and its tools out', () => {
    expect(readFileSync('Dockerfile', 'utf8')).toContain(
      'npm ci --omit=dev --omit=optional --omit=peer --ignore-scripts',
    );
  });
});

describe('runtime image network', () => {
  it('listens on all interfaces inside the container', () => {
    expect(readFileSync('Dockerfile', 'utf8')).toContain('ENV HOST=0.0.0.0');
  });
});
