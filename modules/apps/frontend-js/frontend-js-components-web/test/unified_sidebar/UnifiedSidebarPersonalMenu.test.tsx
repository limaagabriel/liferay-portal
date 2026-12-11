/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {act, render, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {loadModule} from 'frontend-js-web';
import React from 'react';

import '@testing-library/jest-dom';

// eslint-disable-next-line @liferay/portal/no-cross-module-deep-import, @liferay/no-extraneous-dependencies
import {checkAccessibility} from '@liferay/layout-js-components-web/test/__lib__/index';

import UnifiedSidebarPersonalMenu from '../../src/main/resources/META-INF/resources/unified_sidebar/UnifiedSidebarPersonalMenu';

jest.mock('frontend-js-web', () => ({
	...jest.requireActual<typeof import('frontend-js-web')>('frontend-js-web'),
	loadModule: jest.fn(),
}));

const DEFAULT_PROPS = {
	color: 3,
	isImpersonated: false,
	itemsURL: '/items-url',
	notificationsCount: 0,
	showColorSchemeButton: false,
	userName: 'Test Test',
	visible: true,
};

const ITEMS = [
	{
		items: [
			{href: '/my-profile', label: 'My Profile'},
			{href: '/my-account', label: 'Account Settings'},
		],
		label: 'Test Test',
		type: 'group',
	},
	{href: '/sign-out', label: 'Sign Out'},
];

// The shared Jest setup replaces the global fetch with jest-fetch-mock.

const fetchMock = fetch as unknown as {
	mockResponseOnce: (body: string | (() => Promise<string>)) => void;
};

function mockItems(items: Array<object> = ITEMS) {
	fetchMock.mockResponseOnce(JSON.stringify(items));
}

describe('UnifiedSidebarPersonalMenu', () => {
	it('shows the user name and lists the fetched items on click', async () => {
		mockItems();

		render(<UnifiedSidebarPersonalMenu {...DEFAULT_PROPS} />);

		const trigger = screen.getByRole('button', {name: /x-user-profile/});

		expect(trigger).toHaveTextContent('Test Test');
		expect(trigger).toHaveAttribute('aria-expanded', 'false');

		await userEvent.click(trigger);

		expect(trigger).toHaveAttribute('aria-expanded', 'true');

		expect(
			await screen.findByRole('menuitem', {name: 'My Profile'})
		).toHaveAttribute('href', '/my-profile');
		expect(
			screen.getByRole('menuitem', {name: 'Account Settings'})
		).toBeInTheDocument();
		expect(
			screen.getByRole('menuitem', {name: 'Sign Out'})
		).toBeInTheDocument();
		expect(
			screen.queryByRole('button', {name: 'switch-to-dark-mode'})
		).not.toBeInTheDocument();
	});

	it('renders the user name as text, never as markup', () => {
		render(
			<UnifiedSidebarPersonalMenu
				{...DEFAULT_PROPS}
				userName="<img src=x alt=injected />"
			/>
		);

		expect(screen.queryByAltText('injected')).not.toBeInTheDocument();
		expect(
			screen.getByText('<img src=x alt=injected />')
		).toBeInTheDocument();
	});

	it('shows the color scheme switch in the menu header when showColorSchemeButton is set', async () => {
		mockItems();

		render(
			<UnifiedSidebarPersonalMenu
				{...DEFAULT_PROPS}
				showColorSchemeButton
			/>
		);

		await userEvent.click(
			screen.getByRole('button', {name: /x-user-profile/})
		);

		expect(
			await screen.findByRole('button', {name: 'switch-to-dark-mode'})
		).toBeInTheDocument();
		expect(
			screen.getByText('Test Test', {selector: '.dropdown-subheader'})
		).toBeInTheDocument();
	});

	it('focuses the first focusable element of its own menu after a keyboard open', async () => {
		let releaseItems: () => void = () => {};

		// The first menu loads at once. The second one answers only after the
		// keyboard open, which is when the focus moves.

		mockItems();

		fetchMock.mockResponseOnce(
			() =>
				new Promise((resolve) => {
					releaseItems = () => resolve(JSON.stringify(ITEMS));
				})
		);

		render(
			<>
				<UnifiedSidebarPersonalMenu
					{...DEFAULT_PROPS}
					itemsURL="/items-url-1"
					showColorSchemeButton
					userName="First User"
				/>

				<UnifiedSidebarPersonalMenu
					{...DEFAULT_PROPS}
					itemsURL="/items-url-2"
					showColorSchemeButton
					userName="Second User"
				/>
			</>
		);

		await userEvent.tab();
		await userEvent.tab();

		const [, secondTrigger] = screen.getAllByRole('button', {
			name: 'x-user-profile',
		});

		expect(secondTrigger).toHaveFocus();

		await userEvent.keyboard('{Enter}');

		act(() => releaseItems());

		const colorSchemeButton = await screen.findByRole('button', {
			name: 'switch-to-dark-mode',
		});

		await waitFor(() => expect(colorSchemeButton).toHaveFocus());

		expect(
			document.getElementById(
				secondTrigger!.getAttribute('aria-controls') as string
			)
		).toContainElement(colorSchemeButton);
	});

	it('runs the ES module of an item with its configuration', async () => {
		const onClick = jest.fn();

		(loadModule as jest.Mock).mockResolvedValue(onClick);

		mockItems([
			{
				items: [
					{
						jsOnClickConfig: {key: 'value'},
						label: 'Run Module',
						onClickESModule: 'my-module',
					},
				],
				label: 'Test Test',
				type: 'group',
			},
		]);

		render(<UnifiedSidebarPersonalMenu {...DEFAULT_PROPS} />);

		await userEvent.click(
			screen.getByRole('button', {name: /x-user-profile/})
		);
		await userEvent.click(
			await screen.findByRole('menuitem', {name: 'Run Module'})
		);

		await waitFor(() =>
			expect(onClick).toHaveBeenCalledWith({key: 'value'})
		);

		expect(loadModule).toHaveBeenCalledWith('my-module');
	});

	it('links the notifications badge to the notifications page only with unread notifications', () => {
		const {rerender} = render(
			<UnifiedSidebarPersonalMenu
				{...DEFAULT_PROPS}
				notificationsCount={3}
				notificationsURL="/notifications"
			/>
		);

		const link = screen.getByRole('link', {name: '3 new-notification'});

		expect(link).toHaveAttribute('href', '/notifications');
		expect(link).toHaveTextContent('3');

		rerender(
			<UnifiedSidebarPersonalMenu
				{...DEFAULT_PROPS}
				notificationsCount={0}
				notificationsURL="/notifications"
			/>
		);

		expect(screen.queryByRole('link')).not.toBeInTheDocument();
	});

	it('has no accessibility violations', async () => {
		const {container} = render(
			<UnifiedSidebarPersonalMenu
				{...DEFAULT_PROPS}
				isImpersonated
				notificationsCount={2}
				notificationsURL="/notifications"
			/>
		);

		await checkAccessibility({bestPractices: true, context: container});
	});
});
