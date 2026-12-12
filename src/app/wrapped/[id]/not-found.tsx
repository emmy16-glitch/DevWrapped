import Link from "next/link";

export default function ReportNotFound() {
  return (
    <div className="screen welcome">
      <div className="scene-bg scene-welcome" aria-hidden="true" />
      <div className="stage">
        <div className="glass problem">
          <h1>This Wrapped isn&rsquo;t available</h1>
          <p>The link may be mistyped, or its owner has unpublished it. Public reports only exist when their owner chooses to publish them.</p>
          <Link className="btn btn-pink" href="/">Make your own DevWrapped</Link>
        </div>
      </div>
    </div>
  );
}
