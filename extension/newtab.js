import { getStartUrl } from "./shared.js";

// replace(), not assign(): Back from the app shouldn't land on this blank page.
location.replace(await getStartUrl());
