/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {expect, mergeTests} from '@playwright/test';

import {featureFlagsTest} from '../../../fixtures/featureFlagsTest';
import {loginTest} from '../../../fixtures/loginTest';
import {usersAndOrganizationsPagesTest} from '../../../fixtures/usersAndOrganizationsPagesTest';
import {clickAndExpectToBeVisible} from '../../../utils/clickAndExpectToBeVisible';
import {PORTLET_URLS} from '../../../utils/portletUrls';

const test = mergeTests(
	featureFlagsTest({
		'LPD-88120': {enabled: true},
	}),
	loginTest(),
	usersAndOrganizationsPagesTest
);

test(
	'Personal menu is shown only in the sidebar',
	{tag: '@LPD-120933'},
	async ({page, personalMenuPage}) => {
		await page.goto(PORTLET_URLS.cms);

		await clickAndExpectToBeVisible({
			target: personalMenuPage.sidebarAvatar,
			timeout: 2000,
			trigger: page.getByRole('button', {
				exact: true,
				name: 'Open Sidebar',
			}),
		});

		await expect(personalMenuPage.personalBarAvatar).toBeHidden();
	}
);
