# Vitrine - storefront for the E-Commerce API

A React storefront for [noouh1/E-Commerce](https://github.com/noouh1/E-Commerce), an ASP.NET Core 8 API
with products, categories, carts and JWT authentication. Every product, price, cart line and total on
this site comes from the API. There is no mock data in the repository.

## Live

https://e-commerce-frontend-abdelrahman-ehabs-projects.vercel.app

That deployment shows a setup page, not the shelf: the API has no public host yet, so the build has no
`VITE_API_URL`. Set that variable in Vercel, redeploy, and the storefront reads the API's real products.

## Screenshots

Taken against the API running locally, signed in as a real account, with a real cart.

| Desktop | Phone |
| --- | --- |
| ![Product list at desktop width](docs/screenshots/products-desktop.png) | ![Product list at phone width](docs/screenshots/products-phone.png) |
| ![Product page at desktop width](docs/screenshots/product-desktop.png) | ![Product page at phone width](docs/screenshots/product-phone.png) |
| ![Cart at desktop width](docs/screenshots/cart-desktop.png) | ![Cart at phone width](docs/screenshots/cart-phone.png) |

## What it does

- Browse products, filter by category, search by name.
- Open a product: price, description, stock and quantity.
- Register or sign in; the API returns a JWT that this site keeps in the browser and sends as a
  `Bearer` header on every cart call.
- Add to cart, change quantity, remove a line, and read the total back from the API.
- Each account sees its own cart, because the cart belongs to the token's user id.

There is no checkout. The API has no orders or payments endpoints, so the storefront stops at the cart
instead of pretending to take an order.

## Stack

- React 18 + TypeScript, Vite 5, React Router 6
- Hand written CSS on a small token layer (`src/styles/tokens.css`): sand ground, white surface,
  Aime for display type, Melange for text, teal for prices and totals
- No UI framework and no state library; auth and cart live in two small contexts

## Configuration

The API base URL is read from `VITE_API_URL` at build time. There is no default and no fallback.

```bash
# .env.local (not committed)
VITE_API_URL=http://localhost:5080
```

On Vercel, set the same variable under Project Settings -> Environment Variables, then redeploy. A
build without it shows a setup page that explains what is missing instead of inventing products.

## Run it locally

```bash
npm install
cp .env.example .env.local   # then edit VITE_API_URL
npm run dev                  # http://localhost:5173
```

Build and preview the production bundle:

```bash
npm run build
npm run preview
```

The API is an ASP.NET Core 8 project that expects SQL Server. To run it locally without SQL Server,
point it at SQLite with a throwaway copy: add the `Microsoft.EntityFrameworkCore.Sqlite` package,
register `UseSqlite` when `Database:Provider` is `Sqlite`, and call `EnsureCreated()` instead of
`Migrate()`. The screenshots in this repository were taken against a real API running that way.

## The API has to allow this origin (CORS)

The frontend is a separate origin from the API, so the API must send CORS headers. The current
`Program.cs` has no CORS policy, and a browser will block every call without one. Add:

```csharp
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        var origins = (builder.Configuration["Cors:AllowedOrigins"] ?? "")
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod();
    });
});

// after builder.Build(), before UseAuthentication:
app.UseCors("Frontend");
```

and set `Cors:AllowedOrigins` to the frontend's address, for example
`https://e-commerce-frontend.vercel.app,http://localhost:5173`.

## Endpoints used

| Method | Route | Used for |
| --- | --- | --- |
| POST | `/Api/V1/Auth/register` | Create an account, returns the JWT |
| POST | `/Api/V1/Auth/login` | Sign in, returns the JWT |
| GET | `/Api/V1/Products` | Product list, category filter and name search |
| GET | `/Api/V1/Products/{id}` | Product page |
| GET | `/Api/V1/Categories` | Category filter |
| POST | `/Api/V1/Carts` | Create the signed-in user's cart |
| GET | `/Api/V1/Carts` | Find the signed-in user's cart |
| GET | `/Api/V1/Carts/{id}` | Read the cart with its lines and total |
| POST | `/Api/V1/CartItems` | Add a product to the cart |
| PUT | `/Api/V1/CartItems/{id}` | Change a line's quantity |
| DELETE | `/Api/V1/CartItems/{id}` | Remove a line |

Auth endpoints answer with the payload itself; the other endpoints wrap their body in the API's
`Response<T>` envelope. `src/lib/api.ts` handles both.

## Notes

- The API carries no product images, so each product shows a drawn line illustration rather than a
  stand-in photograph.
- Prices are rendered in US dollars because the API stores a bare decimal with no currency.
- The session token is kept in `localStorage` and dropped when it expires.
