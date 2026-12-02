import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        include: [
            'tests/unit/**/*.test.js',
            'tests/component/**/*.test.js',
            'tests/integration/**/*.test.js'
        ],
        environment: 'node',
        setupFiles: ['./tests/setup.js'],
        coverage: {
            provider: 'v8',
            include: ['src/**/*.js', 'public/js/**/*.js'],
            reporter: ['text', 'lcov', 'html']
        }
    }
});
