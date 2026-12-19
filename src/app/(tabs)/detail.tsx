import { View, Text } from 'react-native'
import React from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
export default function detail() {
  return (
    <SafeAreaView>
      <View className="p-4">
        <Text className="font-bold text-lg">detail</Text>
      </View>
    </SafeAreaView>
  )
}