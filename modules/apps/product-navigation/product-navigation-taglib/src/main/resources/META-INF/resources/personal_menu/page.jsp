<%--
/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */
--%>

<%@ include file="/personal_menu/init.jsp" %>

<%
String namespace = StringUtil.randomId() + StringPool.UNDERLINE;

ProductNavigationPersonalMenuTagDisplayContext productNavigationPersonalMenuTagDisplayContext = (ProductNavigationPersonalMenuTagDisplayContext)request.getAttribute(ProductNavigationPersonalMenuTagDisplayContext.class.getName());

String userStickerCssClasses = "sticker";

if (productNavigationPersonalMenuTagDisplayContext.getSize() != null) {
	userStickerCssClasses += " sticker-" + productNavigationPersonalMenuTagDisplayContext.getSize();
}

String impersonateStickerCssClasses = "sticker";

if (productNavigationPersonalMenuTagDisplayContext.getSize() != null) {
	impersonateStickerCssClasses += " sticker-sm";
}
%>

<aui:link hashedFile="<%= true %>" href="product-navigation-taglib/css/main.css" rel="stylesheet" type="text/css" />

<div class="personal-menu-dropdown" id="<%= namespace %>personal_menu_dropdown">
	<c:choose>
		<c:when test="<%= Validator.isNotNull(productNavigationPersonalMenuTagDisplayContext.getLabel()) %>">
			<div><%= productNavigationPersonalMenuTagDisplayContext.getLabel() %></div>
		</c:when>
		<c:otherwise>
			<clay:button
				cssClass="dropdown-toggle"
				displayType="unstyled"
				id='<%= namespace + "personal_menu_dropdown_toggle" %>'
			>
				<span class="<%= userStickerCssClasses %>">
					<liferay-user:user-portrait
						size="<%= productNavigationPersonalMenuTagDisplayContext.getSize() %>"
						user="<%= productNavigationPersonalMenuTagDisplayContext.getUser() %>"
					/>

					<c:if test="<%= themeDisplay.isImpersonated() %>">
						<span class="<%= impersonateStickerCssClasses %> sticker-bottom-right sticker-circle sticker-outside sticker-user-icon" id="impersonate-user-sticker">
							<span class="sticker-overlay">
								<clay:icon
									id="impersonate-user-icon"
									symbol="user"
								/>
							</span>
						</span>
					</c:if>
				</span>
			</clay:button>
		</c:otherwise>
	</c:choose>

	<react:component
		module="{PersonalMenu} from product-navigation-taglib"
		props="<%= productNavigationPersonalMenuTagDisplayContext.getProps() %>"
	/>
</div>