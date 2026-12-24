import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';
import { C } from '@/components/theme';

export default function TabsLayout() {
  return (
    <NativeTabs tintColor={C.accent} minimizeBehavior="onScrollDown" {...(Platform.OS === 'android' && { backgroundColor: '#0B0C0A', indicatorColor: C.sageSoft, iconColor: { default: C.muted, selected: C.accent }, labelStyle: { default: { color: C.muted }, selected: { color: C.accent } } })}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf="sun.max.fill" md="wb_sunny" />
        <NativeTabs.Trigger.Label>Hoy</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="entreno">
        <NativeTabs.Trigger.Icon sf="dumbbell.fill" md="fitness_center" />
        <NativeTabs.Trigger.Label>Entreno</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="alimentacion">
        <NativeTabs.Trigger.Icon sf="fork.knife" md="restaurant" />
        <NativeTabs.Trigger.Label>Comida</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="progreso">
        <NativeTabs.Trigger.Icon sf="chart.line.uptrend.xyaxis" md="show_chart" />
        <NativeTabs.Trigger.Label>Progreso</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="perfil">
        <NativeTabs.Trigger.Icon sf="person.fill" md="person" />
        <NativeTabs.Trigger.Label>Perfil</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
