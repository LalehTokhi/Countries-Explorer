import React, { useEffect, useState, useRef } from "react";
import "./App.css";

const REGIONS = ["all", "Africa", "Americas", "Asia", "Europe", "Oceania"];

export default function App() {
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [region, setRegion] = useState("all");

  const debounceRef = useRef(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 500);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function fetchCountries() {
      try {
        setLoading(true);
        setError(null);

        let url = "";
        if (debouncedSearch.length >= 2) {
          const encoded = encodeURIComponent(debouncedSearch);
          url = `https://restcountries.com/v3.1/name/${encoded}`;
        } else if (region !== "all") {
          const encodedRegion = encodeURIComponent(region);
          url = `https://restcountries.com/v3.1/region/${encodedRegion}`;
        } else {
          url = "https://restcountries.com/v3.1/all";
        }

        const res = await fetch(url, { signal });

        if (!res.ok) {
          if (res.status === 404) {
            setCountries([]);
            setLoading(false);
            return;
          }
          throw new Error(`HTTP ${res.status} - ${res.statusText}`);
        }

        const data = await res.json();

        if (Array.isArray(data)) {
          setCountries(data);
        } else {
          setCountries([]);
        }
      } catch (err) {
        if (err.name === "AbortError") {
          return;
        }
        setError(err.message || "Failed to fetch countries");
        setCountries([]);
      } finally {
        setLoading(false);
      }
    }

    fetchCountries();

    return () => {
      controller.abort();
    };
  }, [debouncedSearch, region]);

  const handleRetry = () => {
    setDebouncedSearch((s) => s + "");
    setError(null);
  };

  const getKey = (country) =>
    country.cca3 || country.ccn3 || country.cca2 || country.name?.common || Math.random().toString(36).slice(2);

  return (
    <div className="app-container">
      <header>
        <h1>Countries Explorer</h1>
        <p className="subtitle">Load countries, search by name, filter by region — with loading & error handling</p>
      </header>

      <section className="controls">
        <input
          type="text"
          placeholder="🔍 Search country (type at least 2 chars)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search countries"
        />

        <select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Filter by region">
          {REGIONS.map((r) => (
            <option key={r} value={r}>
              {r === "all" ? "All" : r}
            </option>
          ))}
        </select>

        <button
          className="clear-btn"
          onClick={() => {
            setSearch("");
            setRegion("all");
          }}
          title="Clear filters"
        >
          Clear filters
        </button>

        <div className="small-note">Tip: search triggers when you type ≥2 chars (debounced 500ms)</div>
      </section>

      <main>
        {loading && <div className="status">Loading countries...</div>}

        {error && (
          <div className="status error">
            <div>Error: {error}</div>
            <button onClick={handleRetry}>Retry</button>
          </div>
        )}

        {!loading && !error && countries.length === 0 && <div className="status no-results">No results found</div>}

        {!loading && !error && countries.length > 0 && (
          <div className="country-grid">
          {countries.map((country) => {
              const name = country.name?.common || "—";
              const regionText = country.region || "—";
              const population = typeof country.population === "number" ? country.population.toLocaleString() : "—";
              const flag = country.flags?.png || country.flags?.svg || "";
              return (
                <article className="country-card" key={getKey(country)}>
                  <div className="flag-wrap">
                    {flag ? <img src={flag} alt={`Flag of ${name}`} loading="lazy" /> : <div className="no-flag">No flag</div>}
                  </div>

                  <h3 className="country-name">🇳🇿 {name}</h3>

                  <p className="meta">
                    <strong>Region:</strong> {regionText}
                  </p>
                  <p className="meta">
                    <strong>Population:</strong> {population}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <footer>
        <small>REST Countries API — https://restcountries.com/</small>
      </footer>
    </div>
  );
}

