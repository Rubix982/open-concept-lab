import type { ReactNode } from "react";
import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import PageArt from "@site/src/components/PageArt";
import { PACKAGES, type Pkg } from "@site/src/data/packages";

function Entry({ pkg }: { pkg: Pkg }): ReactNode {
  return (
    <article className="ocl-pkg__entry">
      <h2 className="ocl-pkg__name">
        <a href={pkg.url} target="_blank" rel="noreferrer">{pkg.title}</a>
        <span className="ocl-pkg__index">{pkg.index}</span>
      </h2>

      <p className="ocl-pkg__question">{pkg.question}</p>

      <pre className="ocl-pkg__install"><code>{pkg.install}</code></pre>

      <p className="ocl-pkg__what">{pkg.what}</p>

      <dl className="ocl-pkg__facts">
        <dt>Dependencies</dt>
        <dd>{pkg.deps}</dd>
        {pkg.measured && (
          <>
            <dt>How often it is wrong</dt>
            <dd>{pkg.measured}</dd>
          </>
        )}
      </dl>

      {pkg.limits && (
        <>
          <h3 className="ocl-pkg__sub">What it does not do</h3>
          <ul className="ocl-pkg__limits">
            {pkg.limits.map((l) => <li key={l}>{l}</li>)}
          </ul>
        </>
      )}

      <h3 className="ocl-pkg__sub">Releases</h3>
      <ul className="ocl-pkg__releases">
        {pkg.releases.map((r) => (
          <li key={r.version}>
            <code>{r.version}</code>
            <span className="ocl-pkg__on">{r.on}</span>
            <span className="ocl-pkg__relWhat">{r.what}</span>
          </li>
        ))}
      </ul>

      <p className="ocl-pkg__actions">
        {pkg.reference && <Link to={pkg.reference}>Reference</Link>}
        <a href={pkg.url} target="_blank" rel="noreferrer">On {pkg.index} ↗</a>
        <a href={pkg.repo} target="_blank" rel="noreferrer">Source ↗</a>
      </p>
    </article>
  );
}

export default function PackagesIndex(): ReactNode {
  return (
    <Layout
      title="Packages"
      description="Installable packages, with what each one measures and how often it is wrong."
    >
      <div className="ocl-page">
        <header className="ocl-page__head ocl-page__head--art">
          <PageArt name="packages" />
          <h1 className="ocl-page__title">Packages</h1>
          <p className="ocl-page__lede">
            Things you can install and run. There is nothing to look at here, so
            each entry gives the install line, the question the package answers,
            what it refuses to do, and how often it has been measured to be
            wrong. Tools with a web page of their own are on{" "}
            <Link to="/shipped">Shipped</Link>; the smaller pages made in an
            afternoon are on <Link to="/built">Built</Link>.
          </p>
        </header>
        {PACKAGES.map((pkg) => (
          <Entry key={pkg.name} pkg={pkg} />
        ))}
      </div>
    </Layout>
  );
}
