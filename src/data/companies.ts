import csvText from "../../data/companies.csv?raw";
import { loadCompanies, type LoadResult } from "./loadCompanies";

/**
 * The dataset bundled with the app. The CSV is imported as text at build time,
 * so the app needs no network request and works offline.
 */
export const bundledLoad: LoadResult = loadCompanies(csvText);
