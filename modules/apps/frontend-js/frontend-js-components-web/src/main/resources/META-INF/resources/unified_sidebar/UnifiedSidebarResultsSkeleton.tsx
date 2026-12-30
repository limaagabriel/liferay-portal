/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import React from 'react';

function UnifiedSidebarResultsSkeleton() {
	return (
		<div
			aria-label={Liferay.Language.get('loading')}
			className="unified-sidebar-results-skeleton"
			role="progressbar"
		>
			<svg className="unified-sidebar-skeleton" viewBox="0 120 280 520">
				<use
					height="640"
					href={`${Liferay.ThemeDisplay.getPathThemeImages()}/skeletons/unified_sidebar.svg#unified-sidebar`}
					width="280"
				/>
			</svg>
		</div>
	);
}

export default UnifiedSidebarResultsSkeleton;
