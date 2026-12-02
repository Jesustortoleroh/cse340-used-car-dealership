// @vitest-environment jsdom

import { afterEach, describe, expect, it } from 'vitest';
import { fireEvent, screen } from '@testing-library/dom';
import '../../public/js/theme.js';

afterEach(() => {
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('data-theme');
    localStorage.clear();
});

describe('theme toggle', () => {
    it('changes and persists the theme when activated', () => {
        document.documentElement.setAttribute('data-theme', 'light');
        document.body.innerHTML = `
            <button id="theme-toggle">
                <span class="theme-icon"></span>
            </button>
        `;

        document.dispatchEvent(new Event('DOMContentLoaded'));

        fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }));

        expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
        expect(localStorage.getItem('theme')).toBe('dark');
        expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument();
    });
});
