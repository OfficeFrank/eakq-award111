export function Brand({ logoUrl }: { logoUrl?: string | null }) {
  return <span className="brand" dir="ltr">
    {logoUrl ? <img className="brand-custom" src={logoUrl} alt="eakq Awards" /> : <>
      <img className="brand-mark" src="/brand/eakq-eagle.png" alt="" />
      <span className="brand-type"><strong>eakq</strong><small>AWARDS</small></span>
    </>}
  </span>;
}
