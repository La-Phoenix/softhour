import type { Metadata } from "next";
import { ProductForm } from "../ProductForm";
export const metadata: Metadata = { title: "New product" };
export default function NewProduct() { return <div className="pg"><h1 className="h">New product</h1><ProductForm /></div>; }
