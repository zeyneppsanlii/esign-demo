import { randomUUID } from 'node:crypto';
import { chmod, mkdir, mkdtemp, readdir, rm, stat, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { toPdfBytes, toVerificationId } from '../src/shared.guards.ts';
import { createUploadStore } from '../src/storage/uploadStore.ts';

const pdf = toPdfBytes(Buffer.from('%PDF-1.7 fake'));
let root: string;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'upload-store-'));
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

describe('upload store', () => {
  it('keeps a private file until it is removed', async () => {
    const directory = join(root, 'uploads');
    const store = createUploadStore(directory);
    const id = toVerificationId(randomUUID());

    await store.save({ id, pdf });
    await expect(store.read(id)).resolves.toEqual(pdf);
    expect((await stat(directory)).mode & 0o777).toBe(0o700);
    expect((await stat(join(directory, `${id}.pdf`))).mode & 0o777).toBe(0o600);

    await store.remove(id);
    await store.remove(id);
    await expect(readdir(directory)).resolves.toEqual([]);
  });

  it('refuses a directory that others can write to', async () => {
    const directory = join(root, 'open');
    await mkdir(directory);
    await chmod(directory, 0o777);
    const id = toVerificationId(randomUUID());
    await expect(createUploadStore(directory).save({ id, pdf })).rejects.toThrow('private');
    await expect(readdir(directory)).resolves.toEqual([]);
  });

  it('refuses a symbolic link as the directory', async () => {
    const target = join(root, 'target');
    const link = join(root, 'link');
    await mkdir(target, { mode: 0o700 });
    await symlink(target, link);
    const id = toVerificationId(randomUUID());
    await expect(createUploadStore(link).save({ id, pdf })).rejects.toThrow('private');
  });
});
