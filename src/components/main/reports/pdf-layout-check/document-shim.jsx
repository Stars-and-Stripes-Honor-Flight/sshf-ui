import { Page, Text, View, StyleSheet, Font, pdf } from '@react-pdf/renderer';
import React from 'react';
import { Document as RealDocument } from '@react-pdf/renderer';

export { Page, Text, View, StyleSheet, Font, pdf };

export function Document(props) {
  return (
    <RealDocument
      {...props}
      onRender={(params) => {
        globalThis.__PDF_LAYOUT__ = params._INTERNAL__LAYOUT__DATA_;
        props.onRender?.(params);
      }}
    />
  );
}
