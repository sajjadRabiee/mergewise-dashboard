import { useApi } from "../api/ApiProvider";
import { Note } from "../ui/Note";
import { connectionBanner } from "./shellModel";

/** A failed request, said plainly (what failed and where). */
export function LoadError({ error }: { error: unknown }) {
  const { auth } = useApi();
  const text = connectionBanner(error, auth.baseUrl);
  return text ? (
    <Note tone="red" role="alert">
      {text}
    </Note>
  ) : null;
}
