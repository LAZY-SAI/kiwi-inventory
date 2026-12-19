import { NativeTabs } from 'expo-router/native-tabs';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';
import { PackageSearch} from 'lucide-react-native'

export default function AppTabs() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  
  return (
    <NativeTabs
      backgroundColor={colors.background}
      indicatorColor={colors.backgroundElement}
      labelStyle={{ selected: { color: colors.text } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require('@/assets/images/tabIcons/home.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      {/* <NativeTabs.Trigger name="explore">
        <NativeTabs.Trigger.Label>Explore</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require('@/assets/images/tabIcons/explore.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger> */}

      <NativeTabs.Trigger name="(tabs)/product">

        <NativeTabs.Trigger.Label>Product</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={require('@/assets/expo.icon/Assets/package-search.png')} />
      </NativeTabs.Trigger>


      <NativeTabs.Trigger name="(tabs)/detail">
        <NativeTabs.Trigger.Label>Detail</NativeTabs.Trigger.Label>
         <NativeTabs.Trigger.Icon src={require('@/assets/expo.icon/Assets/receipt-text.png')}/> 
        </NativeTabs.Trigger>
       
    </NativeTabs>
    
  );
}
