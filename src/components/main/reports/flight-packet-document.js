import * as React from 'react';
import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

const COLOR_SWATCH = {
  Red: { backgroundColor: '#C8102E' },
  White: { backgroundColor: '#FFFFFF', border: '1pt solid #000000' },
  Blue: { backgroundColor: '#0033A0' },
  Green: { backgroundColor: '#00843D' },
  Gold: { backgroundColor: '#C4A35A' },
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 72,
    paddingBottom: 40,
    paddingHorizontal: 28,
    fontFamily: 'Helvetica',
    fontSize: 8,
  },
  header: {
    position: 'absolute',
    top: 16,
    left: 28,
    right: 28,
  },
  title: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  swatchBase: {
    width: 12,
    height: 12,
    marginRight: 6,
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: 0.4,
    borderBottomColor: '#cccccc',
    paddingVertical: 2,
  },
  headerLine: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
    paddingBottom: 2,
    marginBottom: 2,
  },
  cell: {
    paddingRight: 3,
    flexGrow: 0,
  },
  headerCell: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8,
  },
  gap: {
    height: 6,
    marginVertical: 4,
  },
  banner: {
    fontFamily: 'Helvetica-Bold',
    marginBottom: 6,
    fontSize: 9,
  },
  crewBlock: {
    marginTop: 12,
    borderTopWidth: 0.5,
    borderTopColor: '#999999',
    paddingTop: 6,
  },
  crewRow: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  blankLine: {
    marginTop: 4,
    marginBottom: 2,
  },
});

function swatchStyle(colorName) {
  return COLOR_SWATCH[colorName] ?? COLOR_SWATCH.White;
}

function columnWidth(columns, columnId) {
  const base = 52;
  if (columnId === 'warning') return 90;
  if (columnId === 'veteran_last' || columnId === 'guardian_last') return 64;
  if (columnId === 'veteran_first' || columnId === 'guardian_first') return 56;
  if (columnId === 'tip') return 18;
  if (String(columnId).startsWith('stop_')) return 22;
  return base;
}

function RosterPage({ bus, showBanner, banner, isLastRosterPage }) {
  const { meta, dateLabel, rosterColumns, rosterRows, crew } = bus;

  return (
    <Page size="LETTER" orientation="landscape" style={styles.page}>
      <View fixed style={styles.header}>
        <View style={styles.headerRow}>
          <View style={{ ...styles.swatchBase, ...swatchStyle(meta.color) }} />
          <Text style={styles.title}>
            {dateLabel} · {meta.flightName} · {meta.busLabel}
          </Text>
        </View>
        <Text>
          Captain: {meta.busCaptain} · Group: {meta.bus} · Color: {meta.color} · Roll call
        </Text>
        <Text style={styles.blankLine}>Bus Driver Name:</Text>
        <Text style={styles.blankLine}>Return time:</Text>
        {showBanner && banner.length > 0
          ? banner.map((line) => (
              <Text key={line} style={styles.banner}>
                {line}
              </Text>
            ))
          : null}
        <View style={styles.headerLine}>
          {rosterColumns.map((column) => (
            <Text
              key={column.id}
              style={[styles.headerCell, styles.cell, { width: columnWidth(rosterColumns, column.id) }]}
            >
              {column.label}
            </Text>
          ))}
        </View>
      </View>
      {rosterRows.map((row, index) => {
        if (row.marker === 'gap') {
          return <View key={`gap-${index}`} style={styles.gap} />;
        }
        return (
          <View key={`row-${index}`} style={styles.row}>
            {rosterColumns.map((column) => (
              <Text key={column.id} style={[styles.cell, { width: columnWidth(rosterColumns, column.id) }]}>
                {row[column.id] ?? ''}
              </Text>
            ))}
            <Text style={styles.cell}>
              {[row.veteran_last, row.veteran_first, row.guardian_last, row.guardian_first]
                .filter(Boolean)
                .join(' ')}
            </Text>
          </View>
        );
      })}
      {isLastRosterPage && crew?.rows?.length ? (
        <View style={styles.crewBlock}>
          {crew.rows.map((crewRow, idx) => (
            <View key={idx} style={styles.crewRow}>
              <Text>
                {crewRow.position} — {crewRow.first} {crewRow.last}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Page>
  );
}

function CellPage({ bus }) {
  const { meta, dateLabel, cellBusLabel, cell } = bus;

  return (
    <Page size="LETTER" orientation="landscape" style={styles.page}>
      <View fixed style={styles.header}>
        <Text style={styles.title}>
          {dateLabel} · {cellBusLabel}
        </Text>
        <View style={styles.headerLine}>
          {(cell.columns ?? []).map((column) => (
            <Text key={column.id} style={[styles.headerCell, styles.cell, { width: columnWidth(cell.columns, column.id) }]}>
              {column.label}
            </Text>
          ))}
        </View>
      </View>
      {(cell.rows ?? []).map((row, index) => (
        <View key={`cell-${index}`} style={styles.row}>
          {(cell.columns ?? []).map((column) => (
            <Text key={column.id} style={[styles.cell, { width: columnWidth(cell.columns, column.id) }]}>
              {row[column.id] ?? ''}
            </Text>
          ))}
        </View>
      ))}
    </Page>
  );
}

/**
 * Landscape flight packet PDF built from buildFlightPacketModel output.
 */
export function FlightPacketDocument({ model }) {
  const { banner, buses } = model ?? { banner: [], buses: [] };
  let bannerShown = false;

  return (
    <Document>
      {buses.flatMap((bus) => {
        const showBanner = !bannerShown && banner.length > 0;
        if (showBanner) bannerShown = true;
        return [
          <RosterPage
            key={`${bus.meta?.bus}-roster`}
            bus={bus}
            showBanner={showBanner}
            banner={banner}
            isLastRosterPage
          />,
          <CellPage key={`${bus.meta?.bus}-cell`} bus={bus} />,
        ];
      })}
    </Document>
  );
}