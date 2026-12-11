/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.product.navigation.taglib.display.context.test;

import com.liferay.arquillian.extension.junit.bridge.junit.Arquillian;
import com.liferay.layout.test.util.LayoutTestUtil;
import com.liferay.portal.configuration.test.util.CompanyConfigurationTemporarySwapper;
import com.liferay.portal.kernel.json.JSONUtil;
import com.liferay.portal.kernel.model.Group;
import com.liferay.portal.kernel.model.Layout;
import com.liferay.portal.kernel.model.LayoutTypePortlet;
import com.liferay.portal.kernel.model.User;
import com.liferay.portal.kernel.model.UserNotificationDeliveryConstants;
import com.liferay.portal.kernel.model.UserNotificationEvent;
import com.liferay.portal.kernel.portlet.PortletProvider;
import com.liferay.portal.kernel.portlet.PortletProviderUtil;
import com.liferay.portal.kernel.security.permission.PermissionCheckerFactoryUtil;
import com.liferay.portal.kernel.service.CompanyLocalService;
import com.liferay.portal.kernel.service.UserNotificationEventLocalService;
import com.liferay.portal.kernel.test.rule.AggregateTestRule;
import com.liferay.portal.kernel.test.rule.DeleteAfterTestRun;
import com.liferay.portal.kernel.test.util.GroupTestUtil;
import com.liferay.portal.kernel.test.util.RandomTestUtil;
import com.liferay.portal.kernel.test.util.TestPropsValues;
import com.liferay.portal.kernel.test.util.UserTestUtil;
import com.liferay.portal.kernel.theme.ThemeDisplay;
import com.liferay.portal.kernel.util.HashMapDictionaryBuilder;
import com.liferay.portal.kernel.util.HttpComponentsUtil;
import com.liferay.portal.kernel.util.LocaleUtil;
import com.liferay.portal.kernel.util.WebKeys;
import com.liferay.portal.search.test.util.IdempotentRetryAssert;
import com.liferay.portal.test.rule.FeatureFlag;
import com.liferay.portal.test.rule.Inject;
import com.liferay.portal.test.rule.LiferayIntegrationTestRule;
import com.liferay.product.navigation.personal.menu.configuration.PersonalMenuConfiguration;
import com.liferay.product.navigation.personal.menu.util.PersonalApplicationURLUtil;
import com.liferay.product.navigation.taglib.display.context.ProductNavigationPersonalMenuDisplayContext;

import jakarta.servlet.http.HttpServletRequest;

import java.util.Map;
import java.util.concurrent.TimeUnit;

import org.junit.Assert;
import org.junit.Before;
import org.junit.ClassRule;
import org.junit.Rule;
import org.junit.Test;
import org.junit.runner.RunWith;

import org.springframework.mock.web.MockHttpServletRequest;

/**
 * @author Gabriel Lima
 */
@RunWith(Arquillian.class)
public class ProductNavigationPersonalMenuDisplayContextTest {

	@ClassRule
	@Rule
	public static final AggregateTestRule aggregateTestRule =
		new LiferayIntegrationTestRule();

	@Before
	public void setUp() throws Exception {
		_group = GroupTestUtil.addGroup();

		_layout = LayoutTestUtil.addTypeContentLayout(_group);

		_user = UserTestUtil.addUser();
	}

	@Test
	public void testGetProps() throws Exception {
		MockHttpServletRequest mockHttpServletRequest =
			_getMockHttpServletRequest(_user);

		ThemeDisplay themeDisplay =
			(ThemeDisplay)mockHttpServletRequest.getAttribute(
				WebKeys.THEME_DISPLAY);

		themeDisplay.setSignedIn(false);

		Assert.assertNull(_getProps(mockHttpServletRequest));

		themeDisplay.setSignedIn(true);

		Map<String, Object> props = _getProps(mockHttpServletRequest);

		Assert.assertEquals(
			Long.valueOf(_user.getUserId() % 10), props.get("color"));
		Assert.assertFalse((Boolean)props.get("isImpersonated"));

		String itemsURL = HttpComponentsUtil.decodeURL(
			(String)props.get("itemsURL"));

		Assert.assertTrue(
			itemsURL,
			itemsURL.contains("currentURL=" + themeDisplay.getURLCurrent()));
		Assert.assertTrue(
			itemsURL,
			itemsURL.contains(
				"p_p_resource_id=/product_navigation_personal_menu" +
					"/get_personal_menu_items"));
		Assert.assertTrue(
			itemsURL, itemsURL.contains("portletId=" + themeDisplay.getPpid()));

		Assert.assertEquals(
			Integer.valueOf(0), props.get("notificationsCount"));
		Assert.assertFalse(props.containsKey("notificationsURL"));
		Assert.assertEquals(_user.getFullName(), props.get("userName"));
		Assert.assertFalse(props.containsKey("userPortraitURL"));

		_user.setPortraitId(RandomTestUtil.randomLong());

		props = _getProps(mockHttpServletRequest);

		Assert.assertEquals(
			_user.getPortraitURL(themeDisplay), props.get("userPortraitURL"));

		themeDisplay.setRealUser(TestPropsValues.getUser());

		props = _getProps(mockHttpServletRequest);

		Assert.assertTrue((Boolean)props.get("isImpersonated"));

		themeDisplay.setRealUser(_user);

		_addUserNotificationEvent();
		_addUserNotificationEvent();

		props = _getProps(mockHttpServletRequest);

		Assert.assertEquals(
			Integer.valueOf(2), props.get("notificationsCount"));
		Assert.assertNotNull(props.get("notificationsURL"));
		Assert.assertEquals(
			PersonalApplicationURLUtil.getPersonalApplicationURL(
				mockHttpServletRequest,
				PortletProviderUtil.getPortletId(
					UserNotificationEvent.class.getName(),
					PortletProvider.Action.VIEW)),
			props.get("notificationsURL"));

		try (CompanyConfigurationTemporarySwapper
				companyConfigurationTemporarySwapper =
					new CompanyConfigurationTemporarySwapper(
						TestPropsValues.getCompanyId(),
						PersonalMenuConfiguration.class.getName(),
						HashMapDictionaryBuilder.<String, Object>put(
							"showNotificationBadgeInPersonalMenu", false
						).build())) {

			props = IdempotentRetryAssert.retryAssert(
				10, TimeUnit.SECONDS,
				() -> {
					Map<String, Object> notificationProps = _getProps(
						mockHttpServletRequest);

					Assert.assertEquals(
						Integer.valueOf(0),
						notificationProps.get("notificationsCount"));

					return notificationProps;
				});

			Assert.assertFalse(props.containsKey("notificationsURL"));
		}
	}

	@FeatureFlag("LPD-57922")
	@Test
	public void testGetPropsWithColorSchemeFeatureFlag() throws Exception {
		Map<String, Object> props = _getProps(
			_getMockHttpServletRequest(TestPropsValues.getUser()));

		Assert.assertTrue((Boolean)props.get("showColorSchemeButton"));

		props = _getProps(_getMockHttpServletRequest(_user));

		Assert.assertFalse((Boolean)props.get("showColorSchemeButton"));
	}

	private void _addUserNotificationEvent() throws Exception {
		_userNotificationEventLocalService.sendUserNotificationEvents(
			_user.getUserId(), RandomTestUtil.randomString(),
			UserNotificationDeliveryConstants.TYPE_WEBSITE, false,
			JSONUtil.put(
				RandomTestUtil.randomString(), RandomTestUtil.randomString()));
	}

	private MockHttpServletRequest _getMockHttpServletRequest(User user)
		throws Exception {

		MockHttpServletRequest mockHttpServletRequest =
			new MockHttpServletRequest();

		mockHttpServletRequest.setAttribute(WebKeys.LAYOUT, _layout);
		mockHttpServletRequest.setAttribute(
			WebKeys.THEME_DISPLAY,
			_getThemeDisplay(mockHttpServletRequest, user));
		mockHttpServletRequest.setAttribute(WebKeys.USER, user);

		return mockHttpServletRequest;
	}

	private Map<String, Object> _getProps(HttpServletRequest httpServletRequest)
		throws Exception {

		ProductNavigationPersonalMenuDisplayContext
			productNavigationPersonalMenuDisplayContext =
				new ProductNavigationPersonalMenuDisplayContext(
					httpServletRequest);

		return productNavigationPersonalMenuDisplayContext.getProps();
	}

	private ThemeDisplay _getThemeDisplay(
			HttpServletRequest httpServletRequest, User user)
		throws Exception {

		ThemeDisplay themeDisplay = new ThemeDisplay();

		themeDisplay.setCompany(
			_companyLocalService.getCompany(TestPropsValues.getCompanyId()));
		themeDisplay.setLayout(_layout);
		themeDisplay.setLayoutSet(_layout.getLayoutSet());
		themeDisplay.setLayoutTypePortlet(
			(LayoutTypePortlet)_layout.getLayoutType());
		themeDisplay.setLocale(LocaleUtil.ENGLISH);
		themeDisplay.setPermissionChecker(
			PermissionCheckerFactoryUtil.create(user));
		themeDisplay.setPlid(_layout.getPlid());
		themeDisplay.setPpid(RandomTestUtil.randomString());
		themeDisplay.setRealUser(user);
		themeDisplay.setRequest(httpServletRequest);
		themeDisplay.setScopeGroupId(_group.getGroupId());
		themeDisplay.setSignedIn(true);
		themeDisplay.setSiteGroupId(_group.getGroupId());
		themeDisplay.setURLCurrent(RandomTestUtil.randomString());
		themeDisplay.setUser(user);

		return themeDisplay;
	}

	@Inject
	private CompanyLocalService _companyLocalService;

	@DeleteAfterTestRun
	private Group _group;

	private Layout _layout;

	@DeleteAfterTestRun
	private User _user;

	@Inject
	private UserNotificationEventLocalService
		_userNotificationEventLocalService;

}