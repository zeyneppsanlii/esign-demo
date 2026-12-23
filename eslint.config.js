import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const typeDeclarations = [
  {
    selector: 'TSInterfaceDeclaration',
    message: 'Declare interfaces in a *.types.ts file.',
  },
  {
    selector: 'TSTypeAliasDeclaration',
    message: 'Declare type aliases in a *.types.ts file.',
  },
];

const topLevelValues = [
  'Program > VariableDeclaration > VariableDeclarator > :matches(Literal, BinaryExpression, UnaryExpression)',
  'Program > ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > :matches(Literal, BinaryExpression, UnaryExpression)',
].map((selector) => ({
  selector,
  message: 'Define constants in a *.constants.ts file.',
}));

const inlineStrings = {
  selector: [
    'Literal[raw=/^[\'"]/]',
    ':not(ImportDeclaration > Literal)',
    ':not(ExportNamedDeclaration > Literal)',
    ':not(ExportAllDeclaration > Literal)',
    ':not(Property > Literal.key)',
    ':not(PropertyDefinition > Literal.key)',
    ':not(NewExpression[callee.name=/Error$/] > Literal)',
    ':not(BinaryExpression:has(> UnaryExpression[operator="typeof"]) > Literal)',
    ':not(BinaryExpression[operator="in"] > Literal.left)',
    ':not(TSLiteralType > Literal)',
    ':not(TSEnumMember > Literal)',
  ].join(''),
  message: 'Name fixed strings in a *.constants.ts file.',
};

const panelStrings = {
  selector: `${inlineStrings.selector}:not(JSXAttribute > Literal)`,
  message: inlineStrings.message,
};

const jsxText = {
  selector: 'JSXText[value=/\\S/]',
  message: 'Name visible text in a *.constants.ts file.',
};

const MODULES = ['signing', 'timestamp', 'verification'];

const moduleImports = (current) =>
  MODULES.filter((name) => name !== current).map((name) => ({
    group: [`../${name}/*`],
    message: 'Signing, timestamp and verification modules must not import each other.',
  }));

const tryStatement = {
  selector: 'TryStatement',
  message: 'Let errors bubble up. Catch only for an explicit, localized recovery.',
};

export default defineConfig(
  globalIgnores([
    'dist/',
    'coverage/',
    'src/generated/',
    'panel/dist/',
    'panel/test-results/',
    'panel/playwright-report/',
  ]),
  js.configs.recommended,
  {
    files: ['**/*.ts', '**/*.tsx'],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: { 'no-restricted-syntax': ['error', ...typeDeclarations] },
  },
  {
    files: ['src/**/*.ts', 'scripts/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...typeDeclarations,
        ...topLevelValues,
        tryStatement,
        inlineStrings,
      ],
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      'no-magic-numbers': [
        'error',
        { ignore: [0, 1], ignoreArrayIndexes: true, enforceConst: true, detectObjects: true },
      ],
    },
  },
  {
    files: ['panel/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...typeDeclarations,
        ...topLevelValues,
        tryStatement,
        panelStrings,
        jsxText,
      ],
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      'no-magic-numbers': [
        'error',
        { ignore: [0, 1], ignoreArrayIndexes: true, enforceConst: true, detectObjects: true },
      ],
    },
  },
  {
    files: ['src/signing/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: moduleImports('signing') }] },
  },
  {
    files: ['src/verification/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: moduleImports('verification') }] },
  },
  {
    files: ['src/timestamp/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: moduleImports('timestamp') }] },
  },
  {
    files: [
      'src/signing/credentials.ts',
      'src/timestamp/timestampHttp.ts',
      'src/verification/cmsReader.ts',
    ],
    rules: {
      'no-restricted-syntax': ['error', ...typeDeclarations, ...topLevelValues, inlineStrings],
    },
  },
  {
    files: ['**/*.constants.ts', 'src/shared.oids.ts'],
    rules: { 'no-restricted-syntax': ['error', ...typeDeclarations], 'no-magic-numbers': 'off' },
  },
  {
    files: ['src/api/**/*.ts'],
    rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }] },
  },
  {
    files: ['**/*.types.ts'],
    rules: { 'no-restricted-syntax': 'off', 'no-magic-numbers': 'off' },
  },
  {
    files: ['tests/**/*.ts'],
    rules: { 'no-magic-numbers': 'off' },
  },
);
