import AppTabs from '@/components/app-tabs';
import { DbProvider } from '@/db/DbProvider';

export default function TabsLayout() {
  return (
    <>
    <DbProvider>
      <AppTabs/>
    </DbProvider>
    </>
  );
}