import { useEffect, useState } from 'react';
import './App.css';

type MintMark = 'P' | 'D' | 'S' | 'N/A';

type CoinItem = {
  id: string;
  date: string;
  style: string;
  mintMark: MintMark;
  needed: number;
  found: number;
};

type CoinSet = {
  id: string;
  title: string;
  description?: string;
  items: CoinItem[];
};

type Catalog = {
  sets: CoinSet[];
};

type ViewFilter = 'all' | 'needed';

const STORAGE_KEY = 'coinmgr:found-counts:v1';

function formatCatalog(catalog: Catalog): string {
  const formatValue = (value: unknown, indent: number) =>
    JSON.stringify(value, null, 2).replaceAll('\n', `\n${' '.repeat(indent)}`);

  const formatItems = (items: CoinItem[]) => {
    const formatted = items.map((item) => {
      const inline = `{ ${Object.entries(item)
        .map(([key, value]) => `${JSON.stringify(key)}: ${JSON.stringify(value)}`)
        .join(', ')} }`;
      return inline.length + 8 <= 110 ? inline : formatValue(item, 8);
    });
    if (formatted.length === 0) return '[]';
    const inline = `[${formatted.join(', ')}]`;
    if (formatted.length === 1 && '      "items": '.length + inline.length <= 110) return inline;
    return `[\n${formatted.map((item) => `        ${item}`).join(',\n')}\n      ]`;
  };

  const sets = catalog.sets.map((set) => {
    const fields = Object.entries(set).map(
      ([key, value]) =>
        `      ${JSON.stringify(key)}: ${key === 'items' ? formatItems(set.items) : formatValue(value, 6)}`,
    );
    return `    {\n${fields.join(',\n')}\n    }`;
  });
  const fields = Object.entries(catalog).map(
    ([key, value]) =>
      `  ${JSON.stringify(key)}: ${
        key === 'sets' ? (sets.length ? `[\n${sets.join(',\n')}\n  ]` : '[]') : formatValue(value, 2)
      }`,
  );
  return `{\n${fields.join(',\n')}\n}\n`;
}

function downloadCatalog(catalog: Catalog) {
  const url = URL.createObjectURL(new Blob([formatCatalog(catalog)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'coin-catalog.json';
  link.click();
  URL.revokeObjectURL(url);
}

function loadFoundCounts(): Record<string, number> {
  if (typeof window === 'undefined') return {};

  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    if (typeof saved !== 'object' || saved === null || Array.isArray(saved)) return {};

    return Object.fromEntries(
      Object.entries(saved).filter(([, count]) => Number.isInteger(count) && count >= 0),
    ) as Record<string, number>;
  } catch {
    return {};
  }
}

function App() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [foundCounts, setFoundCounts] = useState<Record<string, number>>(loadFoundCounts);
  const [filter, setFilter] = useState<ViewFilter>('all');
  const [expandedSetId, setExpandedSetId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetch(`${import.meta.env.BASE_URL}coin-catalog.json`)
      .then((response) => {
        if (!response.ok) throw new Error('Catalog could not be loaded');
        return response.json() as Promise<Catalog>;
      })
      .then((data) => {
        if (active) setCatalog(data);
      })
      .catch(() => {
        if (active) setLoadError(true);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (expandedSetId === null) return;

    document.getElementById(`heading-${expandedSetId}`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, [expandedSetId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(foundCounts));
    } catch (error) {
      console.warn('Collection progress could not be saved in this browser.', error);
    }
  }, [foundCounts]);

  const getFound = (item: CoinItem) => foundCounts[item.id] ?? item.found;
  const hasFoundCoins = (catalog?.sets ?? []).some((set) => set.items.some((item) => getFound(item) > 0));
  const visibleSets = (catalog?.sets ?? [])
    .map((set) => ({
      ...set,
      items: set.items
        .filter((item) => {
          const found = getFound(item);
          return filter === 'all' || found < item.needed;
        })
        .sort((a, b) => a.date.localeCompare(b.date, undefined, { numeric: true })),
    }))
    .filter((set) => set.items.length > 0);

  const changeFound = (item: CoinItem, amount: number) => {
    setFoundCounts((counts) => ({
      ...counts,
      [item.id]: Math.max(0, (counts[item.id] ?? item.found) + amount),
    }));
  };

  const exportCatalog = () => {
    if (!catalog) return;

    const updatedCatalog: Catalog = {
      ...catalog,
      sets: catalog.sets.map((set) => ({
        ...set,
        items: set.items
          .map((item) => ({ ...item, needed: item.needed - getFound(item), found: 0 }))
          .filter((item) => item.needed > 0),
      })),
    };
    downloadCatalog(updatedCatalog);
  };

  return (
    <div className="app-shell">
      <main>
        <section className="intro">
          <div className="page-title">
            <img
              className="brand-icon"
              src={`${import.meta.env.BASE_URL}icon-512.png`}
              alt=""
              aria-hidden="true"
            />
            <h1>Coin Manager</h1>
          </div>
        </section>

        <section
          className={`collection-tools${hasFoundCoins ? ' has-export' : ''}`}
          aria-label="Collection controls"
        >
          <div className="filter-tabs" role="group" aria-label="Filter entries">
            {(['all', 'needed'] as const).map((option) => (
              <button
                type="button"
                key={option}
                className={filter === option ? 'active' : ''}
                aria-pressed={filter === option}
                onClick={() => setFilter(option)}
              >
                {option === 'all' ? 'All' : 'Needed'}
              </button>
            ))}
          </div>
          {hasFoundCoins && (
            <button className="export-button" type="button" onClick={exportCatalog}>
              Download catalog
            </button>
          )}
        </section>

        {loadError && (
          <p className="notice error" role="alert">
            The public coin catalog could not be loaded. Check that `public/coin-catalog.json` is available.
          </p>
        )}
        {!catalog && !loadError && <p className="loading-state">Opening the ledger…</p>}

        <div className="catalog">
          {visibleSets.map((set) => {
            const setCompleted = set.items.filter((item) => getFound(item) >= item.needed).length;

            return (
              <section className="set-section" key={set.id}>
                <div className="set-heading" id={`heading-${set.id}`}>
                  <div>
                    <h2>{set.title}</h2>
                    {set.description && <p className="set-description">{set.description}</p>}
                  </div>
                  <div className="set-actions">
                    <span className="set-progress">
                      {setCompleted} / {set.items.length} COMPLETE
                    </span>
                    <button
                      className="set-toggle"
                      type="button"
                      aria-label={`${expandedSetId === set.id ? 'Collapse' : 'Expand'} ${set.title}`}
                      aria-expanded={expandedSetId === set.id}
                      aria-controls={`entries-${set.id}`}
                      onClick={() => setExpandedSetId((currentId) => (currentId === set.id ? null : set.id))}
                    ></button>
                  </div>
                </div>
                <div id={`entries-${set.id}`} className="set-entries" hidden={expandedSetId !== set.id}>
                  <div className="column-head" aria-hidden="true">
                    <span>Date</span>
                    <span>Mint</span>
                    <span>Need</span>
                    <span>Found</span>
                  </div>
                  <div className="coin-list" role="list">
                    {set.items.map((item) => {
                      const found = getFound(item);
                      const isComplete = found >= item.needed;

                      return (
                        <div
                          className={`coin-row${isComplete ? ' is-complete' : ''}`}
                          key={item.id}
                          role="listitem"
                        >
                          <span className="coin-date">
                            {item.date}
                            {item.style && <span className="coin-style">{item.style}</span>}
                          </span>
                          <span className={`mint-mark mint-${item.mintMark.replace('/', '').toLowerCase()}`}>
                            {item.mintMark}
                          </span>
                          <span className="needed-count">{item.needed}</span>
                          <div className="found-control">
                            <button
                              type="button"
                              aria-label={`Decrease found count for ${[item.date, item.style, item.mintMark].filter(Boolean).join(' ')}`}
                              onClick={() => changeFound(item, -1)}
                              disabled={found === 0}
                            >
                              −
                            </button>
                            <span className="found-value" aria-live="polite">
                              {found}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase found count for ${[item.date, item.style, item.mintMark].filter(Boolean).join(' ')}`}
                              onClick={() => changeFound(item, 1)}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          })}
          {catalog && visibleSets.length === 0 && <p className="empty-state">No entries match this view.</p>}
        </div>
      </main>

      <footer className="page-footer">
        <span>CATALOG: PUBLIC JSON</span>
        <span>PROGRESS: SAVED IN THIS BROWSER</span>
      </footer>
    </div>
  );
}

export default App;
