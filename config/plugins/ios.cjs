const { withEntitlementsPlist } = require('@expo/config-plugins');

// Free Apple "Personal Team" accounts cannot provision the Push Notifications
// capability, and the Time Sensitive Notifications entitlement needs a paid
// team's App ID capabilities too. Strip both locally with
// EXPO_IOS_DISABLE_PUSH_ENTITLEMENT=1; CI and paid-team builds leave them in so
// push keeps working and needs-input alerts can break through Focus.
const withoutPushEntitlement = (config) =>
  withEntitlementsPlist(config, (config) => {
    delete config.modResults['aps-environment'];
    delete config.modResults['com.apple.developer.usernotifications.time-sensitive'];
    return config;
  });

module.exports = { withoutPushEntitlement };
