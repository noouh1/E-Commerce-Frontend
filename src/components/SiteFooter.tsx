export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <p style={{ margin: 0, maxWidth: '58ch' }}>
          Vitrine, a demonstration shop. Built as a React front end for an ASP.NET Core 8 API. Frontend
          source and API source below.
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
