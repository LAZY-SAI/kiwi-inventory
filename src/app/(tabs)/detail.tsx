import { useState } from "react";
import { Alert, FlatList, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Print from "expo-print";
import { Directory, File } from "expo-file-system";
import { sampleRegister, type RegisterRow } from "@/data/sample-stock-register";
import { buildRegisterHtml } from "@/features/reports/stockRegisterhtml";
import { formatDate } from "@/utils/date";

// Column widths. The item name takes whatever space is left.
const COL = {
  sno: "w-9",
  date: "w-[70px]",
  name: "flex-1",
  received: "w-[62px]",
  issued: "w-[70px]",
  stock: "w-[58px]",
};

function HeaderRow() {
  const h = "text-[11px] font-bold text-gray-800 dark:text-gray-100";
  return (
    <View className="flex-row items-center border-b border-gray-300 bg-gray-200 px-2 py-2 dark:border-gray-700 dark:bg-gray-800">
      <Text className={`${COL.sno} ${h}`}>S.NO</Text>
      <Text className={`${COL.date} ${h}`}>Date</Text>
      <Text className={`${COL.name} ${h}`}>Name of item</Text>
      <Text className={`${COL.received} ${h} text-right`}>Received quantity</Text>
      <Text className={`${COL.issued} ${h} pl-2`}>Issued date</Text>
      <Text className={`${COL.stock} ${h} text-right`}>Stock remaining</Text>
    </View>
  );
}

function DataRow({ row, index }: { row: RegisterRow; index: number }) {
  const t = "text-xs text-gray-800 dark:text-gray-200";
  const shade = index % 2 === 0 ? "bg-white dark:bg-gray-900" : "bg-gray-50 dark:bg-gray-950";
  const stockColor =
    row.stockRemaining === 0 ? "text-red-600 dark:text-red-400 font-bold" : "";

  return (
    <View
      className={`flex-row items-center border-b border-gray-100 px-2 py-2 dark:border-gray-800 ${shade}`}
    >
      <Text className={`${COL.sno} ${t}`}>{index + 1}</Text>
      <Text className={`${COL.date} ${t}`}>{formatDate(row.date)}</Text>
      <Text className={`${COL.name} ${t} pr-1`}>{row.itemName}</Text>
      <Text className={`${COL.received} ${t} text-right`}>{row.receivedQty} L</Text>
      <Text className={`${COL.issued} ${t} pl-2`}>{formatDate(row.issuedDate)}</Text>
      <Text className={`${COL.stock} ${t} text-right ${stockColor}`}>
        {row.stockRemaining} L
      </Text>
    </View>
  );
}

export default function StockRegister() {
  const [exporting, setExporting] = useState(false);

  async function downloadPdf() {
    try {
      setExporting(true);

      // Step 1: create the PDF in a temporary location
      const { uri } = await Print.printToFileAsync({
        html: buildRegisterHtml(sampleRegister),
        width: 595, // A4
        height: 842,
      });

      // Step 2: ask the user which folder to save into (Android folder picker)
      const folder = await Directory.pickDirectoryAsync();

      // Step 3: create the PDF file in that folder and copy the content into it
      const fileName = `stock-register-${new Date().toISOString().slice(0, 10)}.pdf`;
      const target = folder.createFile(fileName, "application/pdf");
      const bytes = await new File(uri).bytes();
      target.write(bytes);

      Alert.alert("Saved", `${fileName} was saved in the folder you chose.`);
    } catch (error) {
      // Closing the folder picker also throws an error. Ignore that case quietly.
      if (String(error).toLowerCase().includes("cancel")) return;
      Alert.alert("Could not save the PDF", String(error));
    } finally {
      setExporting(false);
    }
  }

  return (
    <View className="flex-1 bg-[#F5F7FA] dark:bg-[#1C1C1E]">
      <SafeAreaView style={{ flex: 1 }}>
        <View className="flex-row items-center justify-between px-4 pb-3 pt-4">
          <View>
            <Text className="text-2xl font-bold text-gray-900 dark:text-white">
              Stock Register
            </Text>
            <Text className="text-xs text-gray-500 dark:text-gray-400">
              {sampleRegister.length} items
            </Text>
          </View>

          <Pressable
            onPress={downloadPdf}
            disabled={exporting}
            className={`rounded-lg bg-blue-500 px-4 py-2 ${exporting ? "opacity-50" : ""}`}
          >
            <Text className="font-semibold text-white">
              {exporting ? "Saving..." : "Download PDF"}
            </Text>
          </Pressable>
        </View>

        <View className="mx-4 mb-4 flex-1 overflow-hidden rounded-lg border border-gray-300 dark:border-gray-700">
          <FlatList
            data={sampleRegister}
            keyExtractor={(row) => String(row.id)}
            ListHeaderComponent={<HeaderRow />}
            stickyHeaderIndices={[0]}
            renderItem={({ item, index }) => <DataRow row={item} index={index} />}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}