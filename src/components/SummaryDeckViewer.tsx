import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Palette,
  Printer,
  RefreshCw,
  BookOpen,
} from 'lucide-react';
import {
  BookItem,
  BookLanguage,
  DeckPalette,
  DeckPaletteId,
  GeneratedSummaryDeck,
  SummaryPage,
} from '../types';
import { DECK_PALETTES, getGenreMeta } from '../data/books';
import { BookCover } from './BookCover';
import {
  ComparisonMatrix,
  ConceptFlowDiagram,
  ImpactBarChart,
  InteractiveChecklist,
  JourneyTimeline,
  ThematicDonutChart,
} from './Infographics';

interface SummaryDeckViewerProps {
  book: BookItem;
  deck: GeneratedSummaryDeck | null;
  isLoading: boolean;
  error: string | null;
  activeLanguage: BookLanguage;
  cachedLanguages: BookLanguage[];
  pageCount: 3 | 4 | 5;
  paletteId: DeckPaletteId;
  isSaved: boolean;
  onBackToDetails: () => void;
  onBackToLibrary: () => void;
  onChangeLanguage: (lang: BookLanguage) => void;
  onChangePageCount: (count: 3 | 4 | 5) => void;
  onChangePalette: (id: DeckPaletteId) => void;
  onRegenerate: () => void;
  onToggleSave: () => void;
  onOpenApiKeys?: () => void;
}

function MagazinePageSheet({
  page,
  deck,
  companionPage,
  companionDeck,
  book,
  palette,
  checkedActions,
  onToggleAction,
  showBoth,
}: {
  page: SummaryPage;
  deck: GeneratedSummaryDeck;
  companionPage?: SummaryPage;
  companionDeck?: GeneratedSummaryDeck;
  book: BookItem;
  palette: DeckPalette;
  checkedActions: number[];
  onToggleAction: (idx: number) => void;
  showBoth: boolean;
}) {
  const isBn = deck.outputLanguage === 'bn';
  const displayFont = isBn ? 'font-bengali-display' : 'font-display';
  const bodyFont = isBn ? 'font-bengali-sans' : 'font-sans';
  const bnFont = 'font-bengali-sans';
  const bnDisplayFont = 'font-bengali-display';
  const genreMeta = getGenreMeta(book.genre);

  return (
    <article
      className={`print-page-break rounded-xl bg-white border overflow-hidden ${bodyFont}`}
      style={{
        borderColor: '#E4E1DA',
        boxShadow: '0 2px 12px rgba(19,22,28,0.06)',
      }}
    >
      {/* Top magazine page folio bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 px-6 sm:px-10 py-3.5 border-b text-xs"
        style={{
          borderColor: '#ECEAE4',
          backgroundColor: palette.surfaceTint,
          color: palette.mutedInk,
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold truncate" style={{ color: palette.primary }}>
            {page.kicker}
            {showBoth && companionPage?.kicker ? ` · ${companionPage.kicker}` : ''}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{book.title}</span>
        </div>
        <span className="tabular-nums shrink-0">
          {showBoth
            ? `Page ${page.pageNumber} of ${deck.pageCount} · পৃষ্ঠা ${page.pageNumber}/${deck.pageCount}`
            : isBn
              ? `পৃষ্ঠা ${page.pageNumber} / ${deck.pageCount}`
              : `Page ${page.pageNumber} of ${deck.pageCount}`}
        </span>
      </div>

      {/* Layout 1: Colorful Editorial Cover Spread */}
      {page.layout === 'overview' && (
        <div>
          <div
            className="px-6 sm:px-10 py-10 sm:py-12 text-white"
            style={{
              background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.secondary} 100%)`,
            }}
          >
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_200px] gap-8 items-center">
              <div className="space-y-4">
                <p className="text-xs font-medium text-white/85">
                  {isBn ? genreMeta.labelBn : genreMeta.label}
                  <span className="mx-2" aria-hidden="true">·</span>
                  {book.author}
                  <span className="mx-2" aria-hidden="true">·</span>
                  {deck.readingTime}
                  {showBoth && companionDeck ? ` / ${companionDeck.readingTime}` : ''}
                </p>
                <h2
                  className={`${displayFont} text-3xl sm:text-4xl lg:text-[40px] font-semibold leading-[1.15] tracking-tight`}
                >
                  {page.headline}
                </h2>
                {showBoth && companionPage?.headline && (
                  <p className={`${bnDisplayFont} text-xl sm:text-2xl font-medium text-white/90 leading-snug`}>
                    {companionPage.headline}
                  </p>
                )}
                <p className="text-base leading-relaxed text-white/90 max-w-2xl">
                  {page.lead}
                </p>
                {showBoth && companionPage?.lead && (
                  <p className={`${bnFont} text-sm sm:text-base leading-relaxed text-white/82 max-w-2xl pt-1 border-t border-white/20`}>
                    {companionPage.lead}
                  </p>
                )}
              </div>
              <div className="hidden lg:block w-[176px] justify-self-end">
                <BookCover book={book} size="md" className="ring-1 ring-white/25" />
              </div>
            </div>
          </div>

          <div className="px-6 sm:px-10 py-8 sm:py-10 space-y-10">
            {/* Core thesis strip */}
            <div
              className="rounded-lg p-6 border text-center space-y-2.5"
              style={{
                backgroundColor: palette.primarySoft,
                borderColor: `${palette.primary}29`,
              }}
            >
              <p className="text-xs font-semibold" style={{ color: palette.primary }}>
                {showBoth ? 'Core Thesis · মূল বার্তা' : isBn ? 'মূল বার্তা' : 'Core Thesis'}
              </p>
              <p
                className={`${displayFont} text-xl sm:text-2xl font-medium leading-snug max-w-3xl mx-auto`}
                style={{ color: palette.ink }}
              >
                {deck.coreThesis}
              </p>
              {showBoth && companionDeck?.coreThesis && (
                <p
                  className={`${bnDisplayFont} text-base sm:text-lg leading-relaxed max-w-3xl mx-auto pt-2 border-t`}
                  style={{ color: palette.mutedInk, borderColor: `${palette.primary}22` }}
                >
                  {companionDeck.coreThesis}
                </p>
              )}
            </div>

            {/* 4 Key Visual Snapshot Metrics */}
            {page.stats && page.stats.length > 0 && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {page.stats.slice(0, 4).map((stat, idx) => {
                  const tone = palette.chartSeries[idx % palette.chartSeries.length];
                  const bnStat = companionPage?.stats?.[idx];
                  return (
                    <div
                      key={`${stat.label}-${idx}`}
                      className="rounded-lg p-5 border bg-white"
                      style={{ borderColor: '#EAE7E1' }}
                    >
                      <p
                        className={`${displayFont} text-2xl sm:text-3xl font-semibold tabular-nums`}
                        style={{ color: tone }}
                      >
                        {stat.value}
                      </p>
                      <p className="text-sm font-semibold mt-1.5" style={{ color: palette.ink }}>
                        {stat.label}
                      </p>
                      <p className="text-xs leading-relaxed mt-1" style={{ color: palette.mutedInk }}>
                        {stat.detail}
                      </p>
                      {showBoth && bnStat && (
                        <div className={`${bnFont} mt-2 pt-2 border-t border-[#ECEAE4] text-xs`}>
                          <p className="font-semibold" style={{ color: palette.ink }}>{bnStat.label}</p>
                          <p className="mt-0.5 leading-relaxed" style={{ color: palette.mutedInk }}>{bnStat.detail}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* 3 Foundational Pillars */}
            {page.pillars && page.pillars.length > 0 && (
              <div className="space-y-4">
                <h3 className={`${displayFont} text-xl font-semibold`} style={{ color: palette.ink }}>
                  {showBoth
                    ? 'Three Foundational Pillars · তিনটি মূল স্তম্ভ'
                    : isBn
                      ? 'তিনটি মূল স্তম্ভ'
                      : 'Three Foundational Pillars'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {page.pillars.slice(0, 3).map((pillar, idx) => {
                    const bgList = [palette.primarySoft, palette.secondarySoft, palette.accentSoft];
                    const fgList = [palette.primary, palette.secondary, palette.accent];
                    const bnPillar = companionPage?.pillars?.[idx];
                    return (
                      <div
                        key={`${pillar.number}-${idx}`}
                        className="rounded-lg p-5 border"
                        style={{
                          backgroundColor: bgList[idx % bgList.length],
                          borderColor: `${fgList[idx % fgList.length]}26`,
                        }}
                      >
                        <p
                          className="text-xs font-semibold tabular-nums mb-2"
                          style={{ color: fgList[idx % fgList.length] }}
                        >
                          {pillar.number}.
                        </p>
                        <h4 className="text-base font-semibold mb-2" style={{ color: palette.ink }}>
                          {pillar.title}
                        </h4>
                        <p className="text-sm leading-relaxed" style={{ color: palette.mutedInk }}>
                          {pillar.summary}
                        </p>
                        {showBoth && bnPillar && (
                          <div className={`${bnFont} mt-3 pt-3 border-t text-xs leading-relaxed`} style={{ borderColor: `${fgList[idx % fgList.length]}24` }}>
                            <p className="font-semibold mb-1" style={{ color: palette.ink }}>{bnPillar.title}</p>
                            <p style={{ color: palette.mutedInk }}>{bnPillar.summary}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Layout 2: Core Framework Diagram + Thematic Bar Chart */}
      {page.layout === 'framework' && (
        <div className="px-6 sm:px-10 py-8 sm:py-10 space-y-10">
          <div className="space-y-3 border-b pb-6" style={{ borderColor: '#ECEAE4' }}>
            <h2
              className={`${displayFont} text-3xl sm:text-4xl font-semibold leading-tight`}
              style={{ color: palette.ink }}
            >
              {page.headline}
            </h2>
            {showBoth && companionPage?.headline && (
              <p className={`${bnDisplayFont} text-xl font-medium`} style={{ color: palette.primary }}>
                {companionPage.headline}
              </p>
            )}
            <p className="text-base leading-relaxed max-w-3xl" style={{ color: palette.mutedInk }}>
              {page.lead}
            </p>
            {showBoth && companionPage?.lead && (
              <p className={`${bnFont} text-sm leading-relaxed max-w-3xl`} style={{ color: palette.mutedInk }}>
                {companionPage.lead}
              </p>
            )}
          </div>

          {page.flowSteps && page.flowSteps.length > 0 && (
            <section className="space-y-4">
              <h3 className={`${displayFont} text-xl font-semibold`} style={{ color: palette.ink }}>
                {page.flowTitle || (isBn ? 'মূল ধারণা প্রবাহ' : 'Visual Process & Concept Loop')}
                {showBoth && companionPage?.flowTitle ? ` · ${companionPage.flowTitle}` : ''}
              </h3>
              <ConceptFlowDiagram steps={page.flowSteps} palette={palette} />
              {showBoth && companionPage?.flowSteps && companionPage.flowSteps.length > 0 && (
                <div className={`${bnFont} pt-2`}>
                  <ConceptFlowDiagram steps={companionPage.flowSteps} palette={palette} />
                </div>
              )}
            </section>
          )}

          {page.barData && page.barData.length > 0 && (
            <section
              className="rounded-xl p-6 sm:p-8 border"
              style={{
                backgroundColor: palette.surfaceTint,
                borderColor: '#E8E5DF',
              }}
            >
              <div className="mb-6">
                <h3 className={`${displayFont} text-xl font-semibold`} style={{ color: palette.ink }}>
                  {page.chartTitle || (isBn ? 'মূল বিষয়ের গুরুত্ব বিশ্লেষণ' : 'Thematic Prominence Breakdown')}
                  {showBoth && companionPage?.chartTitle ? ` · ${companionPage.chartTitle}` : ''}
                </h3>
                {page.chartSubtitle && (
                  <p className="text-xs mt-1" style={{ color: palette.mutedInk }}>
                    {page.chartSubtitle}
                  </p>
                )}
              </div>
              <ImpactBarChart data={page.barData} palette={palette} />
              {showBoth && companionPage?.barData && companionPage.barData.length > 0 && (
                <div className={`${bnFont} mt-6 pt-6 border-t border-[#E2DFD9]`}>
                  <ImpactBarChart data={companionPage.barData} palette={palette} />
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* Layout 3: Timeline Journey + Comparison Shift Matrix + Editorial Pull Quote */}
      {page.layout === 'journey' && (
        <div className="px-6 sm:px-10 py-8 sm:py-10 space-y-10">
          <div className="space-y-3 border-b pb-6" style={{ borderColor: '#ECEAE4' }}>
            <h2
              className={`${displayFont} text-3xl sm:text-4xl font-semibold leading-tight`}
              style={{ color: palette.ink }}
            >
              {page.headline}
            </h2>
            {showBoth && companionPage?.headline && (
              <p className={`${bnDisplayFont} text-xl font-medium`} style={{ color: palette.primary }}>
                {companionPage.headline}
              </p>
            )}
            <p className="text-base leading-relaxed max-w-3xl" style={{ color: palette.mutedInk }}>
              {page.lead}
            </p>
            {showBoth && companionPage?.lead && (
              <p className={`${bnFont} text-sm leading-relaxed max-w-3xl`} style={{ color: palette.mutedInk }}>
                {companionPage.lead}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-8 items-start">
            {page.timeline && page.timeline.length > 0 && (
              <section className="space-y-4">
                <h3 className={`${displayFont} text-xl font-semibold`} style={{ color: palette.ink }}>
                  {page.timelineTitle || (isBn ? 'গুরুত্বপূর্ণ ধাপ ও বাঁক' : 'Narrative Arc & Turning Points')}
                </h3>
                <JourneyTimeline nodes={page.timeline} palette={palette} />
                {showBoth && companionPage?.timeline && companionPage.timeline.length > 0 && (
                  <div className={`${bnFont} pt-3`}>
                    <p className="text-xs font-semibold mb-3" style={{ color: palette.primary }}>
                      {companionPage.timelineTitle || 'বাংলায় মূল ধাপসমূহ'}
                    </p>
                    <JourneyTimeline nodes={companionPage.timeline} palette={palette} />
                  </div>
                )}
              </section>
            )}

            <div className="space-y-6">
              {page.pullQuote && (
                <section
                  className="rounded-xl p-7 text-white space-y-3"
                  style={{
                    background: `linear-gradient(155deg, ${palette.secondary} 0%, ${palette.primary} 100%)`,
                  }}
                >
                  <p className={`${displayFont} text-xl sm:text-2xl italic leading-snug`}>
                    “{page.pullQuote}”
                  </p>
                  {showBoth && companionPage?.pullQuote && (
                    <p className={`${bnDisplayFont} text-base leading-relaxed text-white/90 pt-3 border-t border-white/20`}>
                      “{companionPage.pullQuote}”
                    </p>
                  )}
                  {page.pullQuoteContext && (
                    <p className="text-xs text-white/80">{page.pullQuoteContext}</p>
                  )}
                </section>
              )}

              {page.shifts && page.shifts.length > 0 && (
                <section className="space-y-3">
                  <h3 className={`${displayFont} text-xl font-semibold`} style={{ color: palette.ink }}>
                    {page.shiftTitle || (isBn ? 'দৃষ্টিভঙ্গির পরিবর্তন' : 'Perspective Shifts')}
                  </h3>
                  <ComparisonMatrix rows={page.shifts} palette={palette} isBn={isBn} />
                  {showBoth && companionPage?.shifts && companionPage.shifts.length > 0 && (
                    <div className={`${bnFont} pt-3`}>
                      <ComparisonMatrix rows={companionPage.shifts} palette={palette} isBn={true} />
                    </div>
                  )}
                </section>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Layout 4: Deep Dive Donut Breakdown + Concept Glossary */}
      {page.layout === 'deep-dive' && (
        <div className="px-6 sm:px-10 py-8 sm:py-10 space-y-10">
          <div className="space-y-3 border-b pb-6" style={{ borderColor: '#ECEAE4' }}>
            <h2
              className={`${displayFont} text-3xl sm:text-4xl font-semibold leading-tight`}
              style={{ color: palette.ink }}
            >
              {page.headline}
            </h2>
            {showBoth && companionPage?.headline && (
              <p className={`${bnDisplayFont} text-xl font-medium`} style={{ color: palette.primary }}>
                {companionPage.headline}
              </p>
            )}
            <p className="text-base leading-relaxed max-w-3xl" style={{ color: palette.mutedInk }}>
              {page.lead}
            </p>
            {showBoth && companionPage?.lead && (
              <p className={`${bnFont} text-sm leading-relaxed max-w-3xl`} style={{ color: palette.mutedInk }}>
                {companionPage.lead}
              </p>
            )}
          </div>

          {page.donutData && page.donutData.length > 0 && (
            <section
              className="rounded-xl p-6 sm:p-8 border"
              style={{
                backgroundColor: palette.surfaceTint,
                borderColor: '#E8E5DF',
              }}
            >
              <div className="mb-6">
                <h3 className={`${displayFont} text-xl font-semibold`} style={{ color: palette.ink }}>
                  {page.donutTitle || (isBn ? 'বিষয়বস্তুর অনুপাত' : 'Content & Theme Mix')}
                  {showBoth && companionPage?.donutTitle ? ` · ${companionPage.donutTitle}` : ''}
                </h3>
                {page.donutSubtitle && (
                  <p className="text-xs mt-1" style={{ color: palette.mutedInk }}>
                    {page.donutSubtitle}
                  </p>
                )}
              </div>
              <ThematicDonutChart data={page.donutData} palette={palette} />
              {showBoth && companionPage?.donutData && companionPage.donutData.length > 0 && (
                <div className={`${bnFont} mt-6 pt-6 border-t border-[#E2DFD9]`}>
                  <ThematicDonutChart data={companionPage.donutData} palette={palette} />
                </div>
              )}
            </section>
          )}

          {page.glossary && page.glossary.length > 0 && (
            <section className="space-y-4">
              <h3 className={`${displayFont} text-xl font-semibold`} style={{ color: palette.ink }}>
                {page.glossaryTitle || (isBn ? 'মূল ধারণা ও শব্দকোষ' : 'Key Concepts & Mental Models')}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {page.glossary.map((item, idx) => {
                  const accent = palette.chartSeries[idx % palette.chartSeries.length];
                  const bnItem = companionPage?.glossary?.[idx];
                  return (
                    <div
                      key={`${item.term}-${idx}`}
                      className="rounded-lg p-5 border bg-white"
                      style={{ borderColor: '#EAE7E1' }}
                    >
                      <p className="text-xs font-semibold tabular-nums mb-1.5" style={{ color: accent }}>
                        0{idx + 1}.
                      </p>
                      <h4 className="text-base font-semibold" style={{ color: palette.ink }}>
                        {item.term}
                      </h4>
                      <p className="text-sm leading-relaxed mt-1.5" style={{ color: palette.mutedInk }}>
                        {item.meaning}
                      </p>
                      {showBoth && bnItem && (
                        <div className={`${bnFont} mt-3 pt-3 border-t border-[#ECEAE4] text-xs leading-relaxed`}>
                          <p className="font-semibold" style={{ color: palette.ink }}>{bnItem.term}</p>
                          <p className="mt-1" style={{ color: palette.mutedInk }}>{bnItem.meaning}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Layout 5: Interactive Action Playbook & One-Page Cheat Sheet */}
      {page.layout === 'playbook' && (
        <div className="px-6 sm:px-10 py-8 sm:py-10 space-y-10">
          <div className="space-y-3 border-b pb-6" style={{ borderColor: '#ECEAE4' }}>
            <h2
              className={`${displayFont} text-3xl sm:text-4xl font-semibold leading-tight`}
              style={{ color: palette.ink }}
            >
              {page.headline}
            </h2>
            {showBoth && companionPage?.headline && (
              <p className={`${bnDisplayFont} text-xl font-medium`} style={{ color: palette.primary }}>
                {companionPage.headline}
              </p>
            )}
            <p className="text-base leading-relaxed max-w-3xl" style={{ color: palette.mutedInk }}>
              {page.lead}
            </p>
            {showBoth && companionPage?.lead && (
              <p className={`${bnFont} text-sm leading-relaxed max-w-3xl`} style={{ color: palette.mutedInk }}>
                {companionPage.lead}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 items-start">
            {page.actions && page.actions.length > 0 && (
              <section className="space-y-4">
                <h3 className={`${displayFont} text-xl font-semibold`} style={{ color: palette.ink }}>
                  {page.checklistTitle || (isBn ? 'কার্যকর পদক্ষেপের তালিকা' : 'Action & Reflection Checklist')}
                </h3>
                <InteractiveChecklist
                  actions={page.actions}
                  checkedIndices={checkedActions}
                  onToggle={onToggleAction}
                  palette={palette}
                  isBn={isBn}
                />
                {showBoth && companionPage?.actions && companionPage.actions.length > 0 && (
                  <div className={`${bnFont} pt-4 border-t border-[#ECEAE4]`}>
                    <p className="text-xs font-semibold mb-3" style={{ color: palette.primary }}>
                      {companionPage.checklistTitle || 'বাংলায় কার্যকর পদক্ষেপ'}
                    </p>
                    <InteractiveChecklist
                      actions={companionPage.actions}
                      checkedIndices={checkedActions}
                      onToggle={onToggleAction}
                      palette={palette}
                      isBn={true}
                    />
                  </div>
                )}
              </section>
            )}

            <div className="space-y-6">
              {page.audiences && page.audiences.length > 0 && (
                <section
                  className="rounded-xl p-6 border"
                  style={{
                    backgroundColor: palette.secondarySoft,
                    borderColor: `${palette.secondary}26`,
                  }}
                >
                  <h3 className={`${displayFont} text-lg font-semibold mb-3`} style={{ color: palette.ink }}>
                    {showBoth
                      ? 'Who Should Read This · কাদের জন্য'
                      : page.audienceTitle || (isBn ? 'যাদের জন্য সবচেয়ে উপযোগী' : 'Who Should Read This')}
                  </h3>
                  <ul className="space-y-2.5 text-sm leading-relaxed" style={{ color: palette.mutedInk }}>
                    {page.audiences.map((aud, idx) => (
                      <li key={`${aud}-${idx}`} className="flex items-start gap-2.5">
                        <span className="font-semibold tabular-nums" style={{ color: palette.secondary }}>
                          {idx + 1}.
                        </span>
                        <span>
                          {aud}
                          {showBoth && companionPage?.audiences?.[idx] && (
                            <span className={`${bnFont} block text-xs opacity-85 mt-0.5`}>
                              {companionPage.audiences[idx]}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {page.cheatSheet && page.cheatSheet.length > 0 && (
                <section
                  className="rounded-xl p-6 text-white"
                  style={{ backgroundColor: palette.primary }}
                >
                  <h3 className={`${displayFont} text-lg font-semibold mb-3`}>
                    {showBoth ? 'Pocket Takeaways · এক নজরে' : isBn ? 'এক নজরে সারসংক্ষেপ' : 'Pocket Takeaways'}
                  </h3>
                  <ul className="space-y-2.5 text-sm leading-relaxed text-white/92">
                    {page.cheatSheet.map((line, idx) => (
                      <li key={`${line}-${idx}`} className="flex items-start gap-2.5">
                        <span className="text-white/65 tabular-nums shrink-0">{idx + 1}.</span>
                        <span>
                          {line}
                          {showBoth && companionPage?.cheatSheet?.[idx] && (
                            <span className={`${bnFont} block text-xs text-white/80 mt-0.5`}>
                              {companionPage.cheatSheet[idx]}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Subtle footer note on sheet */}
      <div
        className="px-6 sm:px-10 py-3 border-t flex flex-wrap items-center justify-between gap-2 text-[11px]"
        style={{ borderColor: '#ECEAE4', color: palette.mutedInk }}
      >
        <span>
          {deck.editorialNote}
          {showBoth && companionDeck?.editorialNote ? ` · ${companionDeck.editorialNote}` : ''}
        </span>
        <span className="tabular-nums font-medium" style={{ color: palette.primary }}>
          Svādhyā · {isBn ? 'বাংলা' : 'English'}
        </span>
      </div>
    </article>
  );
}

export function SummaryDeckViewer({
  book,
  deck,
  isLoading,
  error,
  activeLanguage,
  cachedLanguages,
  pageCount,
  paletteId,
  isSaved,
  onBackToDetails,
  onBackToLibrary,
  onChangeLanguage,
  onChangePageCount,
  onChangePalette,
  onRegenerate,
  onToggleSave,
  onOpenApiKeys,
}: SummaryDeckViewerProps) {
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [viewMode, setViewMode] = useState<'single' | 'all'>('single');
  const [showPalettePicker, setShowPalettePicker] = useState(false);
  const [checkedActions, setCheckedActions] = useState<number[]>([]);

  const palette: DeckPalette = DECK_PALETTES[paletteId] || DECK_PALETTES['svadhya-royal'];
  const isActiveBn = activeLanguage === 'bn';
  const totalPages = deck?.pages.length || pageCount;

  useEffect(() => {
    setActivePageIndex(0);
    setCheckedActions([]);
  }, [deck?.id]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (viewMode !== 'single' || !deck) return;
      if (e.key === 'ArrowRight') {
        setActivePageIndex((i) => Math.min(deck.pages.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setActivePageIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Escape') {
        onBackToDetails();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [deck, viewMode, onBackToDetails]);

  const toggleAction = (idx: number) => {
    setCheckedActions((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-6 sm:py-8 space-y-6">
      {/* Clean Workspace Control Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E5DDD0]">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBackToDetails}
            className={`inline-flex items-center gap-2 text-sm font-medium text-[#1E1514] hover:text-[#6E0D14] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isActiveBn ? 'font-bengali-sans' : ''
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isActiveBn ? 'বইয়ের বিবরণ' : 'Book details'}</span>
          </button>
          <span className="text-[#D4C7B4]" aria-hidden="true">|</span>
          <button
            type="button"
            onClick={onBackToLibrary}
            className={`text-xs font-medium text-[#261C1A] hover:text-[#6E0D14] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isActiveBn ? 'font-bengali-sans' : ''
            }`}
          >
            {isActiveBn ? 'গ্রন্থাগার' : 'Library'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* 2-Way On-Demand Language Toggle (English / বাংলা) */}
          <div className="inline-flex items-center p-1 rounded-lg bg-[#F2EEE7]" role="group" aria-label="Summary language">
            {(
              [
                { id: 'en', label: 'English' },
                { id: 'bn', label: 'বাংলা' },
              ] as const
            ).map((opt) => {
              const isSelected = activeLanguage === opt.id;
              const isCached = cachedLanguages.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeLanguage(opt.id)}
                  title={isCached ? 'Instant switch (saved)' : `Prepare ${opt.label} summary`}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    opt.id === 'bn' ? 'font-bengali-sans' : ''
                  } ${
                    isSelected
                      ? 'bg-white text-[#6E0D14] font-semibold shadow-xs'
                      : 'text-[#261C1A] hover:text-[#1E1514]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Page Count Selector */}
          <div className="inline-flex items-center p-1 rounded-lg bg-[#F2EEE7]" role="group" aria-label="Number of pages">
            {([3, 4, 5] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => onChangePageCount(cnt)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors tabular-nums whitespace-nowrap cursor-pointer ${
                  pageCount === cnt
                    ? 'bg-white text-[#1E1514] shadow-xs'
                    : 'text-[#261C1A] hover:text-[#1E1514]'
                }`}
              >
                {cnt}p
              </button>
            ))}
          </div>

          {/* Palette Picker */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowPalettePicker((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E5DDD0] bg-white text-[#1E1514] hover:border-[#6E0D14]/40 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Color theme</span>
            </button>
            {showPalettePicker && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-[#E5DDD0] shadow-lg p-2 z-30">
                {Object.values(DECK_PALETTES).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onChangePalette(p.id);
                      setShowPalettePicker(false);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      p.id === paletteId ? 'bg-[#F2EEE7] text-[#1E1514]' : 'text-[#261C1A] hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <span>{p.name}</span>
                    <span className="flex items-center gap-1" aria-hidden="true">
                      <span className="w-3 h-3 rounded-xs" style={{ backgroundColor: p.primary }} />
                      <span className="w-3 h-3 rounded-xs" style={{ backgroundColor: p.secondary }} />
                      <span className="w-3 h-3 rounded-xs" style={{ backgroundColor: p.accent }} />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* View Mode Toggle */}
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'single' ? 'all' : 'single'))}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E5DDD0] bg-white text-[#1E1514] hover:border-[#6E0D14]/40 transition-colors whitespace-nowrap cursor-pointer"
          >
            {viewMode === 'single' ? <LayoutGrid className="w-3.5 h-3.5" /> : <BookOpen className="w-3.5 h-3.5" />}
            <span>{viewMode === 'single' ? 'All pages' : 'Page view'}</span>
          </button>

          {/* Save */}
          {deck && (
            <button
              type="button"
              onClick={onToggleSave}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E5DDD0] bg-white text-[#1E1514] hover:border-[#6E0D14]/40 transition-colors whitespace-nowrap cursor-pointer"
            >
              {isSaved ? <BookmarkCheck className="w-3.5 h-3.5 text-[#6E0D14]" /> : <Bookmark className="w-3.5 h-3.5" />}
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
          )}

          {/* Print / PDF */}
          {deck && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#6E0D14] text-white hover:bg-[#52080D] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Download / Print PDF</span>
            </button>
          )}
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div
          className={`rounded-xl bg-white border border-[#E5DDD0] p-10 sm:p-16 text-center space-y-6 ${
            isActiveBn ? 'font-bengali-sans' : ''
          }`}
        >
          <div className="w-28 mx-auto">
            <BookCover book={book} size="sm" />
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <h2
              className={`${
                isActiveBn ? 'font-bengali-display' : 'font-display'
              } text-2xl font-semibold text-[#1E1514]`}
            >
              {isActiveBn
                ? `${pageCount} পৃষ্ঠার বাংলা সারসংক্ষেপ তৈরি হচ্ছে`
                : `Preparing ${pageCount}-page English summary`}
            </h2>
            <p className="text-sm text-[#261C1A] leading-relaxed">
              {isActiveBn ? (
                <>
                  <span className="font-medium text-[#1E1514]">{book.title}</span>-এর জন্য রঙিন ইনফোগ্রাফিক ও মূল ভাবনা প্রস্তুত করা হচ্ছে।
                </>
              ) : (
                <>
                  Creating visual infographics, charts, and key takeaways for{' '}
                  <span className="font-medium text-[#1E1514]">{book.title}</span>.
                </>
              )}
            </p>
          </div>
          <div className="max-w-xs mx-auto h-1.5 rounded-full bg-[#F2EEE7] overflow-hidden">
            <div
              className="h-full w-1/2 rounded-full animate-pulse"
              style={{ backgroundColor: palette.primary }}
            />
          </div>
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <div className="rounded-xl bg-white border border-[#6E0D14]/25 p-8 sm:p-10 text-center space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#1E1514]">
            {isActiveBn ? 'সারসংক্ষেপ তৈরি করা যায়নি' : 'Could not prepare summary'}
          </h2>
          <p className="text-sm text-[#261C1A] max-w-lg mx-auto leading-relaxed">{error}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {onOpenApiKeys && (
              <button
                type="button"
                onClick={onOpenApiKeys}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg border border-[#C48617] bg-[#FCF6E8] text-[#6E0D14] hover:bg-[#F7EBD0] transition-colors cursor-pointer"
              >
                <span>{isActiveBn ? 'API কী যোগ বা পরিবর্তন করুন' : 'Add / Update AI Keys'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onRegenerate}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#6E0D14] text-white hover:bg-[#52080D] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{isActiveBn ? 'আবার চেষ্টা করুন' : 'Try again'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Rendered Summary Deck */}
      {!isLoading && !error && deck && (
        <div className="space-y-6">
          {viewMode === 'single' ? (
            <>
              <div className="print:hidden">
                <MagazinePageSheet
                  page={deck.pages[activePageIndex] || deck.pages[0]}
                  deck={deck}
                  book={book}
                  palette={palette}
                  checkedActions={checkedActions}
                  onToggleAction={toggleAction}
                  showBoth={false}
                />
              </div>
              <div className="hidden print:block space-y-8">
                {deck.pages.map((p) => (
                  <MagazinePageSheet
                    key={p.pageNumber}
                    page={p}
                    deck={deck}
                    book={book}
                    palette={palette}
                    checkedActions={checkedActions}
                    onToggleAction={toggleAction}
                    showBoth={false}
                  />
                ))}
              </div>

              {/* Bottom Navigation & Visual Thumbnail Strip */}
              <div className="no-print flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
                <button
                  type="button"
                  disabled={activePageIndex === 0}
                  onClick={() => setActivePageIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-[#E5DDD0] bg-white text-[#1E1514] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[#6E0D14]/40 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{isActiveBn ? 'আগের পৃষ্ঠা' : 'Previous'}</span>
                </button>

                <div className="flex items-center gap-2.5 overflow-x-auto max-w-full py-1">
                  {deck.pages.map((p, idx) => {
                    const active = idx === activePageIndex;
                    return (
                      <button
                        key={p.pageNumber}
                        type="button"
                        onClick={() => setActivePageIndex(idx)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                          isActiveBn ? 'font-bengali-sans' : ''
                        } ${
                          active
                            ? 'text-white border-transparent'
                            : 'bg-white text-[#261C1A] border-[#E5DDD0] hover:text-[#1E1514]'
                        }`}
                        style={active ? { backgroundColor: palette.primary } : undefined}
                      >
                        {p.pageNumber}. {p.kicker}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={activePageIndex >= totalPages - 1}
                  onClick={() => setActivePageIndex((i) => Math.min(totalPages - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-[#E5DDD0] bg-white text-[#1E1514] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[#6E0D14]/40 transition-colors cursor-pointer"
                >
                  <span>{isActiveBn ? 'পরের পৃষ্ঠা' : 'Next'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-8">
              {deck.pages.map((p) => (
                <MagazinePageSheet
                  key={p.pageNumber}
                  page={p}
                  deck={deck}
                  book={book}
                  palette={palette}
                  checkedActions={checkedActions}
                  onToggleAction={toggleAction}
                  showBoth={false}
                />
              ))}
            </div>
          )}

          {/* Subtle Regenerate Action */}
          <div className="no-print flex items-center justify-center pt-2">
            <button
              type="button"
              onClick={onRegenerate}
              className={`inline-flex items-center gap-1.5 text-xs font-medium text-[#261C1A] hover:text-[#6E0D14] transition-colors cursor-pointer ${
                isActiveBn ? 'font-bengali-sans' : ''
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>
                {isActiveBn ? 'বাংলা সারসংক্ষেপ পুনরায় তৈরি করুন' : 'Regenerate English summary'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
