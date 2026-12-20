export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <p style={{ margin: 0, maxWidth: '52ch' }}>
          Vitrine is a storefront for a real ASP.NET Core 8 E-Commerce API. Products, carts and totals
          are read from the API; this site stores only your session token.
        </p>
        <div className="footer-links">
          <a href="https://github.com/noouh1/E-Commerce-Frontend" target="_blank" rel="noreferrer">
            Frontend source
          </a>
          <a href="https://github.com/noouh1/E-Commerce" target="_blank" rel="noreferrer">
            API source
          </a>
        </div>
      </div>
    </footer>
  );
}
