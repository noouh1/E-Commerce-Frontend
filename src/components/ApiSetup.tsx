/* Shown when the build has no VITE_API_URL: the site is honest about why it
   cannot show products instead of inventing them. */
export function ApiSetup() {
  return (
    <section className="container setup">
      <h1>This build has no API address yet.</h1>
      <p>
        Vitrine reads everything from the E-Commerce API, so it needs that API&rsquo;s base URL at
        build time. Set <code>VITE_API_URL</code> and rebuild, and the shelf fills with the API&rsquo;s
        real products.
      </p>
      <div className="code-block">
        {`# .env.local in the project root\nVITE_API_URL=http://localhost:5080\n\nnpm run build`}
      </div>
      <p>
        The API has to allow this site&rsquo;s origin. In the API&rsquo;s <code>Program.cs</code>, add a CORS
        policy for this address before the frontend can read products from a browser.
      </p>
    </section>
  );
}
