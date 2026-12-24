import { useEffect, useState } from "react";
import { router } from "expo-router";
import { useDb } from "@/db/DbProvider";
import { emptyProductForm } from "@/features/product/form";
import { createProduct, listBrandNames, listCategories } from "@/utils/queries";
import { ProductForm } from "@/components/product/ProductForm";

export default function NewProduct() {
  const db = useDb();
  const [brandNames, setBrandNames] = useState<string[]>([]);
  const [categoryNames, setCategoryNames] = useState<string[]>([]);

  useEffect(() => {
    (async () => {
      setBrandNames(await listBrandNames(db));
      setCategoryNames(await listCategories(db));
    })();
  }, [db]);

  return (
    <ProductForm
      mode="create"
      initialValues={emptyProductForm}
      brandNames={brandNames}
      categoryNames={categoryNames}
      submitLabel="Save product"
      onSubmit={(product) => {
        createProduct(db, product);
        router.back(); // the Products tab reloads itself when it comes back into view
      }}
    />
  );
}