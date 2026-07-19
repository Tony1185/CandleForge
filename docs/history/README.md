# Documentation History

Specification status: authoritative archive index  
Implementation status: active manifest  
Last reviewed: 2026-07-19  
Release authority: [`../DELIVERY.md`](../DELIVERY.md)

Files under this directory are historical evidence. They are not current product, architecture, delivery, or acceptance authority. Their contents are preserved verbatim; corrections and new decisions belong in active documents.

The repository had an unborn Git branch when these files were archived, so no source commit exists. SHA-256 values below were captured immediately after the move. Original paths are relative to `docs/`.

## Archive Rules

- Do not edit archived content to match current plans.
- Move future obsolete documents with history-preserving Git operations after the baseline commit exists.
- Record original path, archive path, date, source commit, hash, reason, and replacement.
- Verify hashes after archive operations and during release provenance review.
- Link to active replacements rather than adding current annotations inside archived files.
- Historical audits remain valid descriptions of their inspected state, not present implementation claims.

## Plans

| Original path             | Archive path                                                     | SHA-256                                                            | Reason                                                                                                                   | Current replacement                                                                                       |
| ------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `PHASE_0_ARCHITECTURE.md` | [`plans/PHASE_0_ARCHITECTURE.md`](plans/PHASE_0_ARCHITECTURE.md) | `ac1a2180fafbfa62239fc7c17371fabb459bbfae8fb16fe5de268b64ce76d127` | Proposed Next.js/custom-Canvas phase plan conflicts with accepted React/Vite/ECharts architecture and stable release IDs | [`../ARCHITECTURE.md`](../ARCHITECTURE.md), [`../DELIVERY.md`](../DELIVERY.md), and domain specifications |

## Implementation Packets

| Original path                           | Archive path                                                                                     | SHA-256                                                            | Current replacement                                                                                            |
| --------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `PHASE_2_HISTORICAL_SERVICE.md`         | [`packets/PHASE_2_HISTORICAL_SERVICE.md`](packets/PHASE_2_HISTORICAL_SERVICE.md)                 | `34f3d574190882dba8b599e2cc44204608317638253415c46757f788b00c638e` | [`../MARKET_DATA.md`](../MARKET_DATA.md)                                                                       |
| `PHASE_2_LIVE_PUBLIC_DATA.md`           | [`packets/PHASE_2_LIVE_PUBLIC_DATA.md`](packets/PHASE_2_LIVE_PUBLIC_DATA.md)                     | `0995701680eb4c2968ab78a5c701017db66cc6881d21fe1f4cf479849faf2622` | [`../MARKET_DATA.md`](../MARKET_DATA.md)                                                                       |
| `PHASE_2_LOCAL_AGGREGATION.md`          | [`packets/PHASE_2_LOCAL_AGGREGATION.md`](packets/PHASE_2_LOCAL_AGGREGATION.md)                   | `836788e5fa3069ee590c0de0492e8c42303534214a3d7d31598f1413d8471764` | [`../MARKET_DATA.md`](../MARKET_DATA.md)                                                                       |
| `PHASE_2_MARKET_DATA_CAPABILITIES.md`   | [`packets/PHASE_2_MARKET_DATA_CAPABILITIES.md`](packets/PHASE_2_MARKET_DATA_CAPABILITIES.md)     | `3126b4d1e57a1dc3353936d5b4010a3d378fc29eccf221b6dafcef7d7cd8b11c` | [`../MARKET_DATA.md`](../MARKET_DATA.md), [`../FEATURES.md`](../FEATURES.md)                                   |
| `PHASE_2_READ_ONLY_TRANSPORT.md`        | [`packets/PHASE_2_READ_ONLY_TRANSPORT.md`](packets/PHASE_2_READ_ONLY_TRANSPORT.md)               | `d410cd8a3b4a3ada0a33863d9b62f407d4643dd2c615eda24ed0ea69800d2aad` | [`../MARKET_DATA.md`](../MARKET_DATA.md), [`../SELF_HOSTING_AND_SECURITY.md`](../SELF_HOSTING_AND_SECURITY.md) |
| `PHASE_3_CHART_WORKSPACE.md`            | [`packets/PHASE_3_CHART_WORKSPACE.md`](packets/PHASE_3_CHART_WORKSPACE.md)                       | `826858fd3437d9c43247ef6341989753722f3a7fcd96ccc083788a1d709ec222` | [`../CHARTING.md`](../CHARTING.md)                                                                             |
| `PHASE_4_HISTORICAL_PAGINATION.md`      | [`packets/PHASE_4_HISTORICAL_PAGINATION.md`](packets/PHASE_4_HISTORICAL_PAGINATION.md)           | `75e4e315c6f213cb39ddf9ec6bb9257cc7ddefac46e86fddf665cfc9e3db3088` | [`../MARKET_DATA.md`](../MARKET_DATA.md)                                                                       |
| `PHASE_5_PUBLIC_INSTRUMENT_CATALOG.md`  | [`packets/PHASE_5_PUBLIC_INSTRUMENT_CATALOG.md`](packets/PHASE_5_PUBLIC_INSTRUMENT_CATALOG.md)   | `4ecb81c4eaa0ccc079af92545ea6a219e120252a8a9a1e87999f761c4210ff96` | [`../MARKET_DATA.md`](../MARKET_DATA.md), [`../FEATURES.md`](../FEATURES.md)                                   |
| `PHASE_6_PUBLIC_CANDLE_STREAMS.md`      | [`packets/PHASE_6_PUBLIC_CANDLE_STREAMS.md`](packets/PHASE_6_PUBLIC_CANDLE_STREAMS.md)           | `3e5ae5332b3a5c0802ac6a2dd83b6d0ba4311cf1a1be7292a5f9e6554e81540e` | [`../MARKET_DATA.md`](../MARKET_DATA.md)                                                                       |
| `PHASE_7_STREAM_HEALTH_AND_RECOVERY.md` | [`packets/PHASE_7_STREAM_HEALTH_AND_RECOVERY.md`](packets/PHASE_7_STREAM_HEALTH_AND_RECOVERY.md) | `795af877191fc5dbd47ec204cd64d31d1b538e657020a13963baf6ce62a578de` | [`../MARKET_DATA.md`](../MARKET_DATA.md)                                                                       |
| `PHASE_8_STREAM_OBSERVABILITY.md`       | [`packets/PHASE_8_STREAM_OBSERVABILITY.md`](packets/PHASE_8_STREAM_OBSERVABILITY.md)             | `404cb3f0dca972ab77906b5ac4dfea281ee8e4e71962756ae2aba8b8498ffb28` | [`../MARKET_DATA.md`](../MARKET_DATA.md), [`../CHARTING.md`](../CHARTING.md)                                   |
| `PHASE_9_CANDLE_QUALITY_EVIDENCE.md`    | [`packets/PHASE_9_CANDLE_QUALITY_EVIDENCE.md`](packets/PHASE_9_CANDLE_QUALITY_EVIDENCE.md)       | `0000358f2aebbeaaffe3d1778d5132b7631c2d9f8c47136e979679c5c2e25280` | [`../MARKET_DATA.md`](../MARKET_DATA.md), [`../CHARTING.md`](../CHARTING.md)                                   |
| `PHASE_10_ACCESSIBLE_CHART_SUMMARY.md`  | [`packets/PHASE_10_ACCESSIBLE_CHART_SUMMARY.md`](packets/PHASE_10_ACCESSIBLE_CHART_SUMMARY.md)   | `c872a4d0946d67b222d8f3bd9d72e732f93354b184437d353fe218c20ae88a95` | [`../CHARTING.md`](../CHARTING.md), [`../../DESIGN.md`](../../DESIGN.md)                                       |
| `PHASE_11_TIMEFRAME_PROVENANCE.md`      | [`packets/PHASE_11_TIMEFRAME_PROVENANCE.md`](packets/PHASE_11_TIMEFRAME_PROVENANCE.md)           | `079eb84b6e2539c1b27927fdcfadb8b89d295de85c9610ba7a588f7d93958057` | [`../MARKET_DATA.md`](../MARKET_DATA.md), [`../CHARTING.md`](../CHARTING.md)                                   |
| `PHASE_12_SOURCE_VOLUME_CONTEXT.md`     | [`packets/PHASE_12_SOURCE_VOLUME_CONTEXT.md`](packets/PHASE_12_SOURCE_VOLUME_CONTEXT.md)         | `079d19f6491b81f19c9691321503c4df20c143e0c4461a4698463538dae542ec` | [`../MARKET_DATA.md`](../MARKET_DATA.md), [`../CHARTING.md`](../CHARTING.md)                                   |
| `PHASE_13_GUIDED_FIRST_LOAD.md`         | [`packets/PHASE_13_GUIDED_FIRST_LOAD.md`](packets/PHASE_13_GUIDED_FIRST_LOAD.md)                 | `76bd1a3194aebdb74125a77a433362727ee3fa0e2e3f06e4f498edc40735a7b1` | [`../CHARTING.md`](../CHARTING.md)                                                                             |
| `PHASE_14_KEYBOARD_MARKET_SELECTION.md` | [`packets/PHASE_14_KEYBOARD_MARKET_SELECTION.md`](packets/PHASE_14_KEYBOARD_MARKET_SELECTION.md) | `2b8cb26b8d377018ef58e67fa052d926361566cd495ed10d7283542b3d2af119` | [`../../DESIGN.md`](../../DESIGN.md), [`../CHARTING.md`](../CHARTING.md)                                       |
| `PHASE_15_MOBILE_DIAGNOSTICS.md`        | [`packets/PHASE_15_MOBILE_DIAGNOSTICS.md`](packets/PHASE_15_MOBILE_DIAGNOSTICS.md)               | `9607bfaa30d608d68b428735325339575ab61557f2db61ca7c7f5d340a33d43f` | [`../../DESIGN.md`](../../DESIGN.md), [`../CHARTING.md`](../CHARTING.md)                                       |
| `PHASE_16_VISIBLE_CANDLE_GAPS.md`       | [`packets/PHASE_16_VISIBLE_CANDLE_GAPS.md`](packets/PHASE_16_VISIBLE_CANDLE_GAPS.md)             | `017d924e63830441dedc3e0d7eba39cdff6a604a357cbf5124f075fb09c3e3c0` | [`../MARKET_DATA.md`](../MARKET_DATA.md), [`../CHARTING.md`](../CHARTING.md)                                   |
| `PHASE_17_CANDLE_QUALITY_MARKERS.md`    | [`packets/PHASE_17_CANDLE_QUALITY_MARKERS.md`](packets/PHASE_17_CANDLE_QUALITY_MARKERS.md)       | `111df343322c885142803040ba46fdf0c08162e1548fa5efcf0fa00bf73f3475` | [`../MARKET_DATA.md`](../MARKET_DATA.md), [`../CHARTING.md`](../CHARTING.md)                                   |
| `PHASE_18_CHART_DATA_ORIGIN.md`         | [`packets/PHASE_18_CHART_DATA_ORIGIN.md`](packets/PHASE_18_CHART_DATA_ORIGIN.md)                 | `ff96558a3b4065c0356761749756a3afb4689393ac7973f66119ddd6e7f4c15e` | [`../MARKET_DATA.md`](../MARKET_DATA.md), [`../CHARTING.md`](../CHARTING.md)                                   |

The packets were incremental implementation notes with conflicting phase numbers and mixed status semantics. Their validated behavior is retained in the active domain specifications and evidence ledger.

## Audits

| Original path                       | Archive path                                                                                                 | Audit date | SHA-256                                                            | Historical decision   | Current replacement                                                        |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------ | --------------------- | -------------------------------------------------------------------------- |
| `FINAL_RELEASE_ACCEPTANCE_AUDIT.md` | [`audits/2026-07-16/FINAL_RELEASE_ACCEPTANCE_AUDIT.md`](audits/2026-07-16/FINAL_RELEASE_ACCEPTANCE_AUDIT.md) | 2026-07-16 | `46c6f64d51b5973b2e5b165b29628f397efcd6314077397cad6203bb4f9ed8ef` | Not ready for release | [`../FEATURES.md`](../FEATURES.md), [`../ACCEPTANCE.md`](../ACCEPTANCE.md) |
| `PHASE_12_FINAL_READINESS_AUDIT.md` | [`audits/2026-07-16/PHASE_12_FINAL_READINESS_AUDIT.md`](audits/2026-07-16/PHASE_12_FINAL_READINESS_AUDIT.md) | 2026-07-16 | `e30bab09ad514fe970aa148f7c145bddd32bfa6c22e1405c5c669a7833fe64ff` | Not ready             | [`../FEATURES.md`](../FEATURES.md), [`../ACCEPTANCE.md`](../ACCEPTANCE.md) |

These audits inspected an earlier shell and contain repository observations and drawing assumptions that are no longer current. They remain unchanged evidence of the 2026-07-16 review.

## Delivery Traceability

- R0 / CF-00 created the archive structure and manifest.
- R0 / CF-01 bound this archive to initial baseline commit `1d01c5c`.
- R11 / CF-89 will re-verify archive hashes during provenance review.
- R11 / CF-90 will link new dated release evidence without changing these files.
