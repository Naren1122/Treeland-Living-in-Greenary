"use client";

import { Menu, Search, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useLogout, useMe } from "@/features/auth/useAuth";
import { CartDrawer } from "@/features/cart/CartDrawer";
import { useCart } from "@/features/cart/useCart";
import type { CategoryTree } from "@/features/catalog/types";
import { useCategoryTree, useProducts } from "@/features/catalog/useProducts";
import { RestockNotificationCenter } from "@/features/notifications/RestockNotificationCenter";
import { useAppStore } from "@/lib/store";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

export function Navbar() {
  const router = useRouter();
  const { data: categories } = useCategoryTree();
  const hasHydrated = useAppStore((s) => s._hasHydrated);
  const accessToken = useAppStore((s) => s.accessToken);
  const setCartDrawerOpen = useAppStore((s) => s.setCartDrawerOpen);
  const { data: me } = useMe();
  const { data: cart } = useCart();
  const logout = useLogout();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 600);
  const [mobileOpen, setMobileOpen] = useState(false);

 const { data: searchResults } = useProducts(
    debouncedSearch.length >= 2 ? { search: debouncedSearch } : {}
  );

  const handleSignOut = () => {
    logout();
    setMobileOpen(false);
    router.push("/login");
  };

  const renderSearchBox = (onSelect?: () => void, isDark = false) => (
    <div className="relative w-full">
      <Search
        className={`pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 ${
          isDark ? "text-primary-foreground/70" : "text-muted-foreground"
        }`}
      />
      <Input
        placeholder="Search plants..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className={
          isDark
            ? "border-white/20 bg-white/10 pl-8 text-primary-foreground placeholder:text-primary-foreground/65 focus-visible:ring-white/40"
            : "bg-background pl-8"
        }
      />
      {debouncedSearch.length >= 2 && searchResults && (
        <Card className="absolute right-0 left-0 top-11 z-50 shadow-md">
          <CardContent className="p-2">
            {searchResults.results.length === 0 ? (
              <p className="p-2 text-xs text-muted-foreground">No plants found.</p>
            ) : (
              searchResults.results.slice(0, 5).map((item) => (
                <Link
                  key={item.id}
                  href={`/products/${item.slug}`}
                  onClick={() => {
                    setSearch("");
                    onSelect?.();
                  }}
                  className="block rounded px-2 py-1.5 text-sm hover:bg-muted"
                >
                  {item.title}
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-white/15 bg-secondary text-secondary-foreground">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-2 sm:gap-6">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-primary-foreground hover:bg-white/10 hover:text-primary-foreground md:hidden"
                  aria-label="Open navigation menu"
                />
              }
            >
              <Menu className="h-5 w-5" />
            </SheetTrigger>

            <SheetContent side="left" className="w-[85vw] max-w-xs p-0">
              <SheetHeader className="border-b px-4 py-4">
                <SheetTitle className="font-serif text-2xl font-semibold text-primary">
                  Treeland
                </SheetTitle>
              </SheetHeader>

              <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
                {renderSearchBox(() => setMobileOpen(false))}

                <nav className="flex flex-col gap-1">
                  <Button
                    variant="ghost"
                    className="justify-start"
                    nativeButton={false}
                    render={
                      <Link
                        href="/collections/all"
                        onClick={() => setMobileOpen(false)}
                      />
                    }
                  >
                    Shop All
                  </Button>

                  {categories?.map((cat) => (
                    <div key={cat.id} className="space-y-1 pt-2">
                      <Separator className="mb-2" />
                      <Link
                        href={`/collections/${cat.slug}`}
                        onClick={() => setMobileOpen(false)}
                        className="block rounded-md px-3 py-1.5 text-sm font-semibold text-primary hover:bg-muted"
                      >
                        {cat.name}
                      </Link>
                      {(cat.children as unknown as CategoryTree[]).map((child) => (
                        <Link
                          key={child.id}
                          href={`/collections/${child.slug}`}
                          onClick={() => setMobileOpen(false)}
                          className="block rounded-md px-5 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          {child.name}
                        </Link>
                      ))}
                    </div>
                  ))}
                </nav>
              </div>

              <SheetFooter className="border-t p-4">
                {hasHydrated && accessToken ? (
                  <div className="flex flex-col gap-2">
                    {me?.is_staff && (
                      <Button
                        variant="secondary"
                        className="w-full"
                        nativeButton={false}
                        render={
                          <Link href="/admin" onClick={() => setMobileOpen(false)} />
                        }
                      >
                        Admin Panel
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      className="w-full"
                      nativeButton={false}
                      render={
                        <Link href="/account" onClick={() => setMobileOpen(false)} />
                      }
                    >
                      Account
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full"
                      onClick={handleSignOut}
                    >
                      Sign Out
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Button
                      variant="default"
                      className="w-full"
                      nativeButton={false}
                      render={
                        <Link href="/login" onClick={() => setMobileOpen(false)} />
                      }
                    >
                      Sign In
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full"
                      nativeButton={false}
                      render={
                        <Link href="/register" onClick={() => setMobileOpen(false)} />
                      }
                    >
                      Create Account
                    </Button>
                  </div>
                )}
              </SheetFooter>
            </SheetContent>
          </Sheet>

          <Link href="/" className="flex items-center" aria-label="Treeland Home">
            <Image
              src="/logo.webp"
              alt="Treeland"
              width={44}
              height={44}
              className="h-11 w-11 rounded-md bg-background/95 p-0.5 object-contain"
            />
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Button
              variant="ghost"
              className="text-primary-foreground hover:bg-white/10 hover:text-primary-foreground"
              nativeButton={false}
              render={<Link href="/collections/all" />}
            >
              Shop All
            </Button>
            {categories?.map((cat) => (
              <Popover key={cat.id}>
                <PopoverTrigger
                  render={
                    <Button
                      variant="ghost"
                      className="text-primary-foreground hover:bg-white/10 hover:text-primary-foreground"
                    />
                  }
                >
                  {cat.name}
                </PopoverTrigger>
                <PopoverContent className="w-56 p-3">
                  <div className="flex flex-col gap-1">
                    <Link
                      href={`/collections/${cat.slug}`}
                      className="rounded px-2 py-1.5 text-sm font-medium hover:bg-muted"
                    >
                      All {cat.name}
                    </Link>
                    {(cat.children as unknown as CategoryTree[]).map((child) => (
                      <Link
                        key={child.id}
                        href={`/collections/${child.slug}`}
                        className="rounded px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        {child.name}
                      </Link>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden w-48 sm:block md:w-64">{renderSearchBox(undefined, true)}</div>
          <RestockNotificationCenter />

          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Open cart"
            className="relative text-primary-foreground hover:bg-white/10 hover:text-primary-foreground"
            onClick={() => setCartDrawerOpen(true)}
          >
            <ShoppingBag className="h-5 w-5" />
            {(cart?.item_count ?? 0) > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-foreground">
                {cart?.item_count}
              </span>
            )}
          </Button>

          {hasHydrated && accessToken ? (
            <div className="flex items-center gap-2">
              {me?.is_staff && (
                <Button
                  size="sm"
                  className="hidden bg-background text-primary hover:bg-background/90 sm:inline-flex"
                  nativeButton={false}
                  render={<Link href="/admin" />}
                >
                  Admin
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                className="border-white/25 bg-transparent text-primary-foreground hover:bg-white/10 hover:text-primary-foreground"
                nativeButton={false}
                render={<Link href="/account" />}
              >
                Account
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="hidden text-primary-foreground hover:bg-white/10 hover:text-primary-foreground sm:inline-flex"
                onClick={handleSignOut}
              >
                Sign Out
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="border-white/25 bg-transparent text-primary-foreground hover:bg-white/10 hover:text-primary-foreground"
              nativeButton={false}
              render={<Link href="/login" />}
            >
              Sign In
            </Button>
          )}
        </div>
      </div>
      <CartDrawer />
    </header>
  );
}
