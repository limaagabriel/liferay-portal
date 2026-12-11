/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {render, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import '@testing-library/jest-dom';

import UnifiedSidebar from '../../src/main/resources/META-INF/resources/unified_sidebar/UnifiedSidebar';

jest.mock('@clayui/shared', () => ({
	...jest.requireActual('@clayui/shared'),
	useIsMobileDevice: () => false,
}));

const DEFAULT_PROPS = {
	categoryImageUrl: '/images/test-icon.svg',
	label: 'Control Panel',
	onOpenChange: () => {},
};

const PERSONAL_MENU = {
	color: 3,
	isImpersonated: false,
	itemsURL: '/items-url',
	notificationsCount: 0,
	showColorSchemeButton: false,
	userName: 'Test Test',
};

// The shared Jest setup replaces the global fetch with jest-fetch-mock.

const fetchMock = fetch as unknown as {
	mockResponseOnce: (body: string) => void;
};

function mockPersonalMenuItems() {
	fetchMock.mockResponseOnce(
		JSON.stringify([
			{
				items: [{href: '/my-profile', label: 'My Profile'}],
				label: 'Test Test',
				type: 'group',
			},
		])
	);
}

describe('UnifiedSidebar', () => {
	it('renders the label', () => {
		render(<UnifiedSidebar {...DEFAULT_PROPS} />);

		expect(screen.getByText('Control Panel')).toBeInTheDocument();
	});

	it('renders children inside the panel body', () => {
		render(
			<UnifiedSidebar {...DEFAULT_PROPS}>
				<UnifiedSidebar.Body>
					<p>Panel content</p>
				</UnifiedSidebar.Body>
			</UnifiedSidebar>
		);

		expect(screen.getByText('Panel content')).toBeInTheDocument();
	});

	it('applies testId as data-testid', () => {
		render(<UnifiedSidebar {...DEFAULT_PROPS} testId="my-sidebar" />);

		expect(screen.getByTestId('my-sidebar')).toBeInTheDocument();
	});

	describe('when the pointer is over the toggle', () => {
		function renderWithToggle(
			props: Partial<React.ComponentProps<typeof UnifiedSidebar>> = {}
		) {
			render(
				<>
					<button aria-controls="navigation">Toggle</button>

					<UnifiedSidebar
						{...DEFAULT_PROPS}
						navigationId="navigation"
						{...props}
					/>
				</>
			);
		}

		it('shows the peek as an overlay without the backdrop', async () => {
			renderWithToggle({backdrop: true});

			const panel = screen.getByTestId('unified-sidebar');

			expect(panel).not.toHaveClass('c-slideout-show');

			await userEvent.hover(screen.getByText('Toggle'));

			expect(panel.closest('.c-slideout')).not.toHaveClass(
				'c-slideout-push'
			);
			expect(panel).toHaveClass('c-slideout-show');
			expect(
				document.querySelector('.c-slideout-backdrop')
			).not.toBeInTheDocument();
		});

		it('hides the peek on Escape without unpinning the sidebar', async () => {
			const onOpenChange = jest.fn();

			renderWithToggle({onOpenChange});

			const panel = screen.getByTestId('unified-sidebar');

			await userEvent.hover(screen.getByText('Toggle'));

			expect(panel).toHaveClass('c-slideout-show');

			await userEvent.keyboard('{Escape}');

			await waitFor(() =>
				expect(panel).not.toHaveClass('c-slideout-show')
			);

			expect(onOpenChange).not.toHaveBeenCalled();
		});

		it('pins the sidebar from the header toggle of the peek', async () => {
			const onOpenChange = jest.fn();

			renderWithToggle({onOpenChange});

			await userEvent.hover(screen.getByText('Toggle'));

			const headerToggle = screen.getByLabelText('pin-product-menu');

			expect(headerToggle).toHaveAttribute('aria-expanded', 'false');
			expect(headerToggle.querySelector('img')).toHaveAttribute(
				'src',
				'/images/test-icon.svg'
			);

			await userEvent.click(headerToggle);

			expect(onOpenChange).toHaveBeenCalledWith(true);
		});

		it('hides the peek from the close button without unpinning the sidebar', async () => {
			const onOpenChange = jest.fn();

			renderWithToggle({onOpenChange});

			const panel = screen.getByTestId('unified-sidebar');

			await userEvent.hover(screen.getByText('Toggle'));

			expect(panel).toHaveClass('c-slideout-show');

			await userEvent.click(screen.getByLabelText('close-product-menu'));

			await waitFor(() =>
				expect(panel).not.toHaveClass('c-slideout-show')
			);

			expect(onOpenChange).not.toHaveBeenCalled();
		});
	});

	describe('the personal menu', () => {
		it('renders its trigger only with the personalMenu prop, outside the body', () => {
			const children = (
				<UnifiedSidebar.Body>
					<p>Panel content</p>
				</UnifiedSidebar.Body>
			);

			const {rerender} = render(
				<UnifiedSidebar {...DEFAULT_PROPS} open>
					{children}
				</UnifiedSidebar>
			);

			expect(
				screen.queryByRole('button', {name: /x-user-profile/})
			).not.toBeInTheDocument();

			rerender(
				<UnifiedSidebar
					{...DEFAULT_PROPS}
					open
					personalMenu={PERSONAL_MENU}
				>
					{children}
				</UnifiedSidebar>
			);

			const trigger = screen.getByRole('button', {
				name: /x-user-profile/,
			});

			expect(trigger).toHaveTextContent('Test Test');
			expect(trigger.closest('.sidebar-footer')).toBeInTheDocument();
			expect(
				screen.getByText('Panel content').closest('.sidebar-body')
			).not.toContainElement(trigger);
		});

		it('closes an open menu when the sidebar is no longer open', async () => {
			mockPersonalMenuItems();

			const {rerender} = render(
				<UnifiedSidebar
					{...DEFAULT_PROPS}
					open
					personalMenu={PERSONAL_MENU}
				/>
			);

			const trigger = screen.getByRole('button', {
				name: /x-user-profile/,
			});

			await userEvent.click(trigger);

			expect(trigger).toHaveAttribute('aria-expanded', 'true');

			rerender(
				<UnifiedSidebar
					{...DEFAULT_PROPS}
					open={false}
					personalMenu={PERSONAL_MENU}
				/>
			);

			expect(trigger).toHaveAttribute('aria-expanded', 'false');
		});
	});

	it('unpins the pinned sidebar from its header toggle', async () => {
		const onOpenChange = jest.fn();

		const {container} = render(
			<UnifiedSidebar
				{...DEFAULT_PROPS}
				onOpenChange={onOpenChange}
				open
			/>
		);

		const headerToggle = screen.getByLabelText('unpin-product-menu');

		expect(headerToggle).toHaveAttribute('aria-expanded', 'true');
		expect(container.querySelector('img')).not.toBeInTheDocument();

		await userEvent.click(headerToggle);

		expect(onOpenChange).toHaveBeenCalledWith(false);
	});

	it('closes the pinned sidebar from a keyboard only close button', async () => {
		const onOpenChange = jest.fn();

		render(
			<UnifiedSidebar
				{...DEFAULT_PROPS}
				onOpenChange={onOpenChange}
				open
			/>
		);

		const closeButton = screen.getByLabelText('close-product-menu');

		expect(closeButton).toHaveClass('sr-only-focusable');

		await userEvent.click(closeButton);

		expect(onOpenChange).toHaveBeenCalledWith(false);
	});

	it('labels the close button with the caller message', () => {
		render(
			<UnifiedSidebar
				{...DEFAULT_PROPS}
				headerMessages={{closeAriaLabel: 'Close Applications'}}
				open
			/>
		);

		expect(screen.getByLabelText('Close Applications')).toBeInTheDocument();
	});
});
