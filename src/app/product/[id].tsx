import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Text, View } from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useDb } from "@/db/DbProvider";
import type { ProductFormValues } from "@/features/product/form";
import {
  archiveProduct,
  getProductForEdit,
  listBrandNames,
  listCategories,
  updateProduct,
  type ProductListItem,
} from "@/utils/queries";
import { ProductForm } from "@/components/product/ProductForm";
import { paisaToRs } from "@/utils/money";
import { fromBase } from "@/utils/units";

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <View className="flex-1 items-center justify-center bg-[#F5F7FA] dark:bg-[#1C1C1E]">{children}</View>
  );
}

export default function EditProduct() {
  const db = useDb();
  const { id } = useLocalSearchParams<{ id: string }>();
  const productId = Number(id);

  const [product, setProduct] = useState<ProductListItem | null>(null);
  const [brandNames, setBrandNames] = useState<string[]>([]);
  const [categoryNames, setCategoryNames] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [p, brands, categories] = await Promise.all([
        getProductForEdit(db, productId),
        listBrandNames(db),
        listCategories(db),
      ]);
      if (cancelled) return;
      setProduct(p);
      setBrandNames(brands);
      setCategoryNames(categories);
      setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [db, productId]);

  if (!loaded) {
    return (
      <Centered>
        <ActivityIndicator />
      </Centered>
    );
  }

  if (!product) {
    return (
      <Centered>
        <Text className="text-gray-900 dark:text-white">This product was not found.</Text>
      </Centered>
    );
  }

  // Turn the saved numbers (paisa, ml, packs) back into the text the form shows.
  const initialValues: ProductFormValues = {
    brand: product.brand,
    name: product.name,
    category: product.category ?? "",
    measure: product.measure,
    types: product.types.map((t) => ({
      key: `t-${t.id}`,
      id: t.id,
      name: t.name ?? "",
      variants: t.variants.map((v) => {
        const size = fromBase(v.sizeBase, product.measure);
        return {
          key: `v-${v.id}`,
          id: v.id,
          size: size.value,
          unit: size.unit,
          dealerPriceRs: v.dealerPricePaisa == null ? "" : String(paisaToRs(v.dealerPricePaisa)),
          sellPriceRs: v.sellPricePaisa == null ? "" : String(paisaToRs(v.sellPricePaisa)),
          lowStockPacks: String(v.lowStockPacks),
          openingPacks: "",
          stockPacks: v.stockPacks,
        };
      }),
    })),
  };

  function confirmArchive() {
    Alert.alert(
      "Remove product?",
      "It will be hidden from your lists. Past sales and stock history are kept.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => {
            archiveProduct(db, productId);
            router.back();
          },
        },
      ],
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: product.name }} />
      <ProductForm
        mode="edit"
        initialValues={initialValues}
        brandNames={brandNames}
        categoryNames={categoryNames}
        submitLabel="Save changes"
        onSubmit={(parsed) => {
          updateProduct(db, productId, parsed);
          router.back();
        }}
        onArchive={confirmArchive}
        onAdjustType={(typeId) =>
          router.push({ pathname: "/stock/adjust", params: { typeId: String(typeId) } })
        }
      />
    </>
  );
}