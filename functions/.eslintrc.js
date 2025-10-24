module.exports = {
  env: {
    es6: true,
    node: true,
  },
  extends: [
    'eslint:recommended',
    'google',
  ],
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module',
  },
  rules: {
    'quotes': ['error', 'single'],
    'semi': ['error', 'always'],
    'max-len': ['warn', { 'code': 100 }],
    'no-console': 'warn',
    'require-jsdoc': 'off',
    'indent': ['error', 2],
    'object-curly-spacing': ['error', 'always'],
    'comma-dangle': ['error', 'always-multiline'],
  },
};