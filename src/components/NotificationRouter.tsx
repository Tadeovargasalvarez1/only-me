import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';

/** Al tocar un aviso, abre la pantalla que corresponde. */
export function NotificationRouter() {
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const url = response?.notification.request.content.data?.url;
    if (typeof url !== 'string') return;
    Notifications.clearLastNotificationResponse();
    router.navigate(url as Href);
  }, [response]);
  return null;
}
