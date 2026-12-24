import { Sheet } from "@/components/sheet";

export default function NotFound() {
  return <Sheet><h1 className="text-3xl">This page washed off.</h1><p className="mt-4 text-lg">The link may be old or mistyped.</p><a className="btn btn-ink mt-8 w-full" href="/">Back to the shop</a></Sheet>;
}
