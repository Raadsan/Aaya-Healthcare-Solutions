"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { io } from "socket.io-client";

import { apiErrorMessage } from "@/api/errors";
import { getData, getList, sendForm, sendJson } from "@/api/http";
import { StatusBadge } from "@/components/data/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { readSession } from "@/lib/session";
import { resolveImageUrl, when } from "@/lib/format";

type RequestRow = {
  id: number;
  status: string;
  description?: string | null;
  adminNote?: string | null;
  images?: string[];
  imageUrl?: string;
  createdAt: string;
};

type ProductRow = { id: number; name: string };
type AddressRow = { id: number; street?: string; city?: string; isDefault?: boolean };

export function CustomerPortalScreen() {
  const session = typeof window === "undefined" ? null : readSession();
  const customerId = session?.customerId ?? null;
  const token = session?.token ?? null;
  const [ready, setReady] = useState(false);
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [addresses, setAddresses] = useState<AddressRow[]>([]);
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [productId, setProductId] = useState("");
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [source, setSource] = useState("other");
  const [requestId, setRequestId] = useState("");
  const [addressId, setAddressId] = useState("");
  const [discountNote, setDiscountNote] = useState<string | null>(null);

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    if (!customerId) return;
    getData<RequestRow[]>("/customer-requests/mine")
      .then((rows) => setRequests(Array.isArray(rows) ? rows : []))
      .catch((caught) => setError(apiErrorMessage(caught)));
    getList<ProductRow>("/products", { limit: 50 })
      .then((result) => setProducts(result.rows))
      .catch(() => undefined);
    getList<AddressRow>("/addresses", { limit: 20 })
      .then((result) => {
        setAddresses(result.rows);
        const preferred = result.rows.find((item) => item.isDefault) || result.rows[0];
        if (preferred) setAddressId(String(preferred.id));
      })
      .catch(() => undefined);
    getData<{ customerDiscount?: { code?: string; type?: string; value?: number } | null }>("/cart")
      .then((cart) => {
        if (cart.customerDiscount) {
          const label = cart.customerDiscount.type === "percentage"
            ? `${cart.customerDiscount.value}%`
            : `$${cart.customerDiscount.value}`;
          setDiscountNote(`Your discount ${cart.customerDiscount.code || label} will be applied at checkout.`);
        }
      })
      .catch(() => undefined);
  }, [customerId]);

  useEffect(() => {
    if (!token) return;
    const origin = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/api\/?$/, "");
    const socket = io(origin, { auth: { token } });
    socket.on("request:updated", (request: RequestRow) => {
      setRequests((current) => {
        const exists = current.some((item) => item.id === request.id);
        return exists ? current.map((item) => (item.id === request.id ? { ...item, ...request } : item)) : [request, ...current];
      });
    });
    socket.on("notification:new", (notice: { title?: string; message?: string }) => {
      if (notice?.message) setError(null);
    });
    return () => {
      socket.close();
    };
  }, [token]);

  if (!ready) return null;

  if (!session) {
    return (
      <main className="mx-auto max-w-lg p-6">
        <h1 className="text-2xl font-semibold">Customer request</h1>
        <p className="mt-2 text-sm text-muted-foreground">Fadlan login samee si aad sawirada iyo description-ka u soo raaciso.</p>
        <Link href="/" className="mt-4 inline-flex h-8 items-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground">
          Login samee
        </Link>
      </main>
    );
  }

  if (!customerId) {
    return (
      <main className="mx-auto max-w-lg p-6">
        <h1 className="text-2xl font-semibold">Customer request</h1>
        <p className="mt-2 text-sm text-muted-foreground">This page is for customer accounts.</p>
      </main>
    );
  }

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!files.length) {
      setError("Soo geli ugu yaraan hal sawir.");
      return;
    }
    setPending(true);
    setError(null);
    const body = new FormData();
    body.set("description", description);
    body.set("notes", description);
    files.forEach((file) => body.append("images", file));
    try {
      const created = await sendForm<RequestRow>("post", "/customer-requests", body);
      setRequests((current) => [created, ...current]);
      setDescription("");
      setFiles([]);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await sendJson("post", "/reviews", {
        productId: Number(productId),
        rating: Number(rating),
        comment,
      });
      setComment("");
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  async function placeFromRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await sendJson("post", "/orders", {
        addressId: Number(addressId),
        source,
        requestId: source === "customer_request" ? Number(requestId) : undefined,
      });
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  const accepted = requests.filter((item) => item.status === "accept");

  return (
    <main className="mx-auto grid max-w-3xl gap-8 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Customer request</h1>
        <p className="text-sm text-muted-foreground">
          {session.user.fullName} · {session.user.phone || session.customer?.email || session.user.email}
        </p>
        {discountNote ? <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{discountNote}</p> : null}
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <form className="grid gap-3 rounded-xl border p-4" onSubmit={submitRequest}>
        <h2 className="font-medium">Soo dir request</h2>
        <label className="grid gap-1.5 text-sm font-medium">
          Description
          <textarea className="min-h-24 rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm" required value={description} onChange={(event) => setDescription(event.target.value)} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Images (1 or more)
          <Input type="file" accept="image/*" multiple required onChange={(event) => setFiles(Array.from(event.target.files || []))} />
        </label>
        <Button type="submit" disabled={pending}>
          Submit request
        </Button>
      </form>

      <section className="grid gap-3">
        <h2 className="font-medium">My requests</h2>
        {requests.length === 0 ? <p className="text-sm text-muted-foreground">No requests yet.</p> : null}
        {requests.map((item) => (
          <article key={item.id} className="rounded-xl border p-4">
            <div className="flex items-center justify-between gap-2">
              <StatusBadge value={item.status} />
              <span className="text-xs text-muted-foreground">{when(item.createdAt)}</span>
            </div>
            <p className="mt-2 text-sm">{item.description}</p>
            {item.adminNote ? <p className="mt-1 text-sm text-rose-600">{item.adminNote}</p> : null}
            <div className="mt-2 flex flex-wrap gap-2">
              {(item.images?.length ? item.images : item.imageUrl ? [item.imageUrl] : []).map((url) => (
                <img key={url} src={resolveImageUrl(url)} alt="" className="h-16 w-16 rounded object-cover" />
              ))}
            </div>
          </article>
        ))}
      </section>

      {accepted.length > 0 ? (
        <form className="grid gap-3 rounded-xl border p-4" onSubmit={placeFromRequest}>
          <h2 className="font-medium">Create order from accepted request</h2>
          <p className="text-sm text-muted-foreground">Cart-ka waa inuu alaab ku jiro kahor intaadan order gelin.</p>
          <label className="grid gap-1.5 text-sm font-medium">
            Source
            <select className="h-9 rounded-lg border border-input bg-transparent px-2" value={source} onChange={(event) => setSource(event.target.value)}>
              <option value="customer_request">Customer request</option>
              <option value="other">Other</option>
            </select>
          </label>
          {source === "customer_request" ? (
            <label className="grid gap-1.5 text-sm font-medium">
              Request
              <select className="h-9 rounded-lg border border-input bg-transparent px-2" value={requestId} onChange={(event) => setRequestId(event.target.value)}>
                <option value="">Choose</option>
                {accepted.map((item) => (
                  <option key={item.id} value={item.id}>
                    #{item.id} · {item.description?.slice(0, 40)}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="grid gap-1.5 text-sm font-medium">
            Address
            <select className="h-9 rounded-lg border border-input bg-transparent px-2" value={addressId} onChange={(event) => setAddressId(event.target.value)}>
              {addresses.map((item) => (
                <option key={item.id} value={item.id}>
                  {[item.street, item.city].filter(Boolean).join(", ") || `Address #${item.id}`}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" disabled={pending || !addressId}>
            Place order
          </Button>
        </form>
      ) : null}

      <form className="grid gap-3 rounded-xl border p-4" onSubmit={submitReview}>
        <h2 className="font-medium">Product review</h2>
        <label className="grid gap-1.5 text-sm font-medium">
          Product
          <select className="h-9 rounded-lg border border-input bg-transparent px-2" required value={productId} onChange={(event) => setProductId(event.target.value)}>
            <option value="">Choose a product</option>
            {products.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Rating
          <select className="h-9 rounded-lg border border-input bg-transparent px-2" value={rating} onChange={(event) => setRating(event.target.value)}>
            {[5, 4, 3, 2, 1].map((value) => (
              <option key={value} value={value}>
                {value} star{value === 1 ? "" : "s"}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Review
          <textarea className="min-h-20 rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm" value={comment} onChange={(event) => setComment(event.target.value)} />
        </label>
        <Button type="submit" disabled={pending || !productId}>
          Submit review
        </Button>
      </form>
    </main>
  );
}
