interface PhotoCreditProps { author: string; source: string; license: string; licenseUrl: string }

/** The credit these photo licences require, shown on the photo. */
export default function PhotoCredit({ author, source, license, licenseUrl }: PhotoCreditProps) {
  return (
    <small className="photo-credit">
      <a href={source} target="_blank" rel="noreferrer">Photo by {author}</a>, cropped and darkened, <a href={licenseUrl} target="_blank" rel="license noreferrer">{license}</a>
    </small>
  );
}
