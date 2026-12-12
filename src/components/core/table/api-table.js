'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import PropTypes from 'prop-types';

import Box from '@mui/material/Box';
import useMediaQuery from '@mui/material/useMediaQuery';
import { 
    Divider, 
    LinearProgress, 
    Skeleton, 
    Table, 
    TableBody, 
    TableCell, 
    TablePagination, 
    TableRow, 
    Tabs, 
    Tab,
    Chip,
    Stack,
    Button,
    Typography } from '@mui/material';
import { Circle as CircleIcon } from '@phosphor-icons/react/dist/ssr/Circle';
import { CheckCircle as CheckCircleIcon } from '@phosphor-icons/react/dist/ssr/CheckCircle';


import { ErrorState } from '@/components/core/error-state';
import { EmptyState } from '@/components/core/empty-state';
import { DataTable } from '@/components/core/data-table';
import { TextFilterButton } from '@/components/core/table/text-filter';
import { ComboFilterButton } from '@/components/core/table/combo-filter';
import { paths } from '@/paths';
import { formatFlightNameForDisplay, ensureFlightPrefix } from '@/lib/flights';
import { isValidPhoneSearchTerm } from '@/lib/phone-search';
import { classifySearchResults } from '@/lib/search-match';

import { api } from '@/lib/api';

const phoneFilterValidate = (value) => ({
  valid: isValidPhoneSearchTerm(value),
  message: 'Enter at least 3 digits',
});

const isActiveFilterValue = (filter) => {
  if (filter.property === 'phoneNum') {
    return isValidPhoneSearchTerm(filter.value);
  }
  if (filter.property === 'status') {
    return filter.value != undefined && filter.value !== '' && filter.value !== 'All' && filter.value !== 'Active';
  }

  return filter.value != undefined && filter.value !== '';
};


let LoadingOrEmptyMessage = ({ rows, entityFriendlyName, columns, tablePageData, isLoading, filtered, onClearFilters }) => {
    if (isLoading) {
        let skeletonRows = [];
        let skeletons = [];
        
        columns.forEach((column, index)=> {
            skeletons.push(
                <TableCell key={Date.now() + index} sx={{ width: column.width,
                    minWidth: column.width,
                    maxWidth: column.width,
                    marginRight: "20px" }}>
                    <Skeleton animation="wave" width={column.width} />
                </TableCell>
            );
        });

        for (let ii = 0; ii < tablePageData.rowsPerPage; ii++) {
            skeletonRows.push(
                <TableRow key={Date.now() + ii}>
                    {skeletons}
                </TableRow>
            );
        }



        return (
            <React.Fragment>
                <Box sx={{ p: 3, padding: 0 }}>
                    <LinearProgress />
                </Box>
                <Table>
                    <TableBody>
                        {skeletonRows}
                    </TableBody>
                </Table>
            </React.Fragment>

        )
    }
    return (
        !rows.length ? (
            <EmptyState
                message={filtered ? 'No results match these filters.' : 'No results found.'}
                actionLabel={filtered ? 'Clear filters' : undefined}
                onAction={filtered ? onClearFilters : undefined}
            />
        ) : null
    )
}

let TableTabs = ({ tableTabs, handleTabChange, currentTab }) => {
    if (tableTabs.length > 0) {
        return (
            <React.Fragment>
                <Tabs onChange={handleTabChange} sx={{ px: 3 }} value={currentTab} variant="scrollable">
                    {tableTabs.map((tab) => (
                    <Tab
                        icon={<Chip label={tab.count} size="small" variant="soft" />}
                        iconPosition="end"
                        key={tab.value}
                        label={tab.label}
                        sx={{ minHeight: 'auto' }}
                        tabIndex={0}
                        value={tab.value}
                    />
                    ))}
                </Tabs>
                <Divider />
            </React.Fragment>

        )
    }

    return (
        <React.Fragment/>
    )
}

let FiltersAndSorts = ({ filters, sorts, handleChange, handleClearFilters }) => {
    // Check if any filter has a value, including hidden ones (like lastName from quick search)
    const hasFilters = filters.some((f) => {
      if (f.hidden) {
        return f.value != undefined && f.value !== '';
      }

      return isActiveFilterValue(f);
    });
    let filterButtons = [];
    let sortButtons = [];
    
    if (filters.length > 0) {
        filters.forEach(f => {
            // Skip hidden filters (like lastName which is handled by quick search)
            if (f.hidden) {
                return;
            }
            
            let filterButton = <TextFilterButton 
                key={f.property}
                value={f.value || f.defaultValue || ''} 
                label={f.propertyFriendlyName} 
                handleChange={ (value) => {
                    handleChange(f.property, value);
                }} />

            switch (f.filterType) {
                case "combo":
                    filterButton = <ComboFilterButton 
                        key={f.property}
                        value={f.value || f.defaultValue || ''} 
                        label={f.propertyFriendlyName} 
                        options={f.options}
                        handleChange={ (value) => {
                            handleChange(f.property, value);
                        }} />
                    break;
                case "phone":
                    filterButton = <TextFilterButton
                        key={f.property}
                        value={f.value || f.defaultValue || ''}
                        label={f.propertyFriendlyName}
                        applyMode="explicit"
                        helperText="Enter at least 3 digits"
                        placeholder={f.placeholder || 'Phone number...'}
                        validate={phoneFilterValidate}
                        handleChange={(value) => {
                            handleChange(f.property, value);
                        }}
                    />
                    break;
            }

            filterButtons.push(filterButton);
        });
        
    }

    if (sorts.length > 0) {

    }

    if (filterButtons.length > 0 || sortButtons.length > 0){
        return (
            <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap', p: 2 }}>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flex: '1 1 auto', flexWrap: 'wrap' }}>
                    { filterButtons }
                    {hasFilters ? <Button onClick={handleClearFilters}>Clear filters</Button> : null}
                </Stack>

            </Stack>
        )
    }
   
    return;
}

const defaultFilter = [];

export function ApiTable({ 
    entity, 
    entityFriendlyName = entity,  
    columns = [], 
    readyToFetch = true, 
    customMapping, 
    defaultRowsPerPage = 10,
    tabs = [],
    updateMappingFilters = () => {},
    filters = defaultFilter,
    sorts = [],
    urlParams = "",
    hidePagination = false,
    mobileCardView = null,
    hideFilters = false,
    onRowsChange = () => {},
    stickyHeader = false,
}) 
{

    const searchParams = useSearchParams();
    const isVeteransAndGuardiansSearch = entity === 'VeteransAndGuardians';
    const phoneSearchQuery = isVeteransAndGuardiansSearch ? searchParams.get('phoneNum') || '' : '';
    const nameSearchQuery = isVeteransAndGuardiansSearch ? searchParams.get('lastName') || '' : '';
    const searchMatchQuery = phoneSearchQuery || nameSearchQuery;
    const searchMatchType = phoneSearchQuery ? 'phone' : 'name';
    
    // Create a memoized version of filters with values from URL params for display
    // This avoids mutating the filters prop and prevents unnecessary re-renders
    const filtersWithUrlValues = React.useMemo(() => {
        return filters.map(f => {
            const urlValue = searchParams.get(f.property);
            // URL params are the source of truth - if param exists in URL, use it (even if empty string)
            // If param doesn't exist in URL (null), use undefined to clear the filter
            // Don't fall back to f.value as that's stale state from parent
            let displayValue = urlValue !== null ? urlValue : undefined;
            
            // For flight filter, remove SSHF- prefix for display
            if (f.property === 'flight' && displayValue) {
                displayValue = formatFlightNameForDisplay(displayValue);
            }
            
            return {
                ...f,
                value: displayValue
            };
        });
    }, [filters, searchParams]);
    
    

    const router = useRouter();
    const isMobile = useMediaQuery('(max-width:899px)'); // md breakpoint
    const [rows, setRows] = React.useState([]);
    const [exactOnly, setExactOnly] = React.useState(false);
    const [tablePageData, setTablePageData] = React.useState({
        rowsPerPage: defaultRowsPerPage,
        page: 0,
        count: 100
    });
    const [isLoading, setIsLoading] = React.useState(false);
    const [loadError, setLoadError] = React.useState(null);
    const [tableTabs, setTableTabs] = React.useState(tabs);
    const [currentTab, setCurrentTab] = React.useState(tableTabs[0]?.value || '');
    const [tabFilter, setTabFilter] = React.useState(tableTabs[0]?.filter || '');
    const [userSorts, setUserSorts] = React.useState(sorts);

    const { exactMatches, similarMatches } = React.useMemo(() => {
        if (!searchMatchQuery) {
            return { exactMatches: rows, similarMatches: [] };
        }

        return classifySearchResults(rows, searchMatchQuery, searchMatchType);
    }, [rows, searchMatchQuery, searchMatchType]);

    const hasSimilarResults = isVeteransAndGuardiansSearch && Boolean(searchMatchQuery) && similarMatches.length > 0;
    const visibleResultCount =
        isVeteransAndGuardiansSearch && searchMatchQuery && exactOnly ? exactMatches.length : rows.length;

    const displayedRows = React.useMemo(() => {
        if (!searchMatchQuery || !isVeteransAndGuardiansSearch) {
            return rows;
        }

        const exactRows = exactMatches.map((row) => ({
            ...row,
            searchMatch: 'exact',
            searchQuery: searchMatchQuery,
            searchType: searchMatchType,
        }));
        const visibleSimilarRows = exactOnly ? [] : similarMatches;
        const similarRows = visibleSimilarRows.map((row) => ({
            ...row,
            searchMatch: 'similar',
            searchQuery: searchMatchQuery,
            searchType: searchMatchType,
        }));
        const divider =
            exactRows.length > 0 && similarRows.length > 0
                ? [{
                    id: '__similar-results-divider__',
                    searchSectionDivider: true,
                    similarCount: similarRows.length,
                }]
                : [];

        return [...exactRows, ...divider, ...similarRows];
    }, [exactMatches, exactOnly, isVeteransAndGuardiansSearch, rows, searchMatchQuery, searchMatchType, similarMatches]);

    React.useEffect(() => {
        setExactOnly(false);
    }, [searchMatchQuery, searchMatchType]);

    const showLoading = () => {
        setIsLoading(true);
        setRows([]);
    }

    const onPageChange = (_, page) => {
        let tempPageData = { ...tablePageData };
        tempPageData.page = page;

        showLoading();
        setTablePageData(tempPageData);
    }

    const onRowsPerPageChange = (_, rowsPerPage) => {
        let tempPageData = { ...tablePageData };
        tempPageData.rowsPerPage = rowsPerPage.props.value;

        showLoading();
        setTablePageData(tempPageData);
    }

    const handleTabChange = (_, tabValue) => {
        const tab = tableTabs.find((t) => t.value == tabValue);
        setCurrentTab(tab.value);
        setTabFilter(tab.filter);
    }

    const fetchEntity = async () => {
        showLoading();
        try {    
            let filterParams = {};
            
            // Set default status filter to 'Active' if not specified
            filterParams.status = 'Active';
            
            // Handle tab filter (assuming tab.value corresponds to status)
            if (currentTab) {
                filterParams.status = currentTab;
            }
            
            // Read all filter values directly from URL params to ensure they're always current
            // This handles the case when page is refreshed and filters are in URL but not yet synced to filters array
            filters.forEach(f => {
                const urlValue = searchParams.get(f.property);
                if (urlValue) {
                    if (f.property === 'lastName') {
                        filterParams.lastname = urlValue;
                    } else if (f.property === 'phoneNum') {
                        if (isValidPhoneSearchTerm(urlValue)) {
                            filterParams.phone_num = urlValue;
                        }
                    } else if (f.property === 'status') {
                        filterParams.status = urlValue;
                    } else if (f.property === 'flight') {
                        // Ensure SSHF- prefix is present for API calls
                        filterParams.flight = ensureFlightPrefix(urlValue);
                    }
                }
            });
            
            // Also check for lastName directly from URL (for quick search, even if not in filters array)
            const lastNameFromUrl = searchParams.get('lastName');
            if (lastNameFromUrl && !filterParams.lastname && !filterParams.phone_num) {
                filterParams.lastname = lastNameFromUrl;
            }

            const phoneNumFromUrl = searchParams.get('phoneNum');
            if (phoneNumFromUrl && !filterParams.phone_num && isValidPhoneSearchTerm(phoneNumFromUrl)) {
                filterParams.phone_num = phoneNumFromUrl;
            }

            if (filterParams.phone_num) {
                delete filterParams.lastname;
            }
            
            // Also check for flight directly from URL (flight filter is added dynamically, may not be in filters array on refresh)
            const flightFromUrl = searchParams.get('flight');
            if (flightFromUrl && !filterParams.flight) {
                // Ensure SSHF- prefix is present for API calls
                filterParams.flight = ensureFlightPrefix(flightFromUrl);
            }
            
            // Ensure flight param has SSHF- prefix if it was set from filters array
            if (filterParams.flight) {
                filterParams.flight = ensureFlightPrefix(filterParams.flight);
            }
            
            // Set pagination
            filterParams.limit = tablePageData.rowsPerPage;
            
            // Call the API
            const response = await api.search(filterParams);
            
            if (response) {
                // Map the API response to the expected format
                const results = response.rows.map(row => {
                    return {
                        ...row.value,
                        id: row.id
                    }
                });
                
                // Apply custom mapping if provided
                const mappedData = customMapping ? results.map(customMapping) : results;
                
                let tempPageData = { ...tablePageData };
                tempPageData.count = response.total_rows;
                setTablePageData(tempPageData);
                setLoadError(null);
                setRows(mappedData);
            } else {
                setLoadError({ status: null, message: "Couldn't load these results." });
                setRows([]);
            }
            
            setIsLoading(false);
        } catch (error) {
            console.error('Error fetching data:', error);
            setLoadError({
                status: error.status,
                message: "Couldn't load these results.",
            });
            setRows([]);
            setIsLoading(false);
        }
    };

    const fetchTabCounts = async () => {
        try {
            let tempTabs = [...tableTabs];
            
            // Skip if no tabs or using mock data
            if (tempTabs.length === 0 || process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true') {
                return;
            }
            
            // Fetch counts for each tab (status)
            for (let t of tempTabs) {
                try {
                    const response = await api.search({
                        limit: 0,
                        status: t.value
                    });
                    
                    if (response) {
                        t.count = response.total_rows;
                    }
                } catch (error) {
                    console.error(`Error fetching count for tab ${t.value}:`, error);
                    // Keep the existing count if there's an error
                }
            }
            
            setTableTabs(tempTabs);
        } catch (error) {
            console.error('Error fetching tab counts:', error);
        }
    }

  
    const updateSearchParams = React.useCallback(
      (newFilters, newSortDir, clearAllFilters = false) => {
        const currentParams = new URLSearchParams(window.location.search);
        const searchParamsBuilder = new URLSearchParams();
        
        // Known filter properties that should be managed
        const knownFilterProperties = new Set(['lastName', 'status', 'flight', 'phoneNum']);

        // Start with all current params
        currentParams.forEach((value, key) => {
            // Skip filter params - we'll handle them separately
            if (!knownFilterProperties.has(key)) {
                searchParamsBuilder.set(key, value);
            }
        });

        // Handle filter params
        if (clearAllFilters) {
            // When clearing, don't add any filter params (they're already excluded above)
        } else {
            // Update/add filter values from newFilters
            newFilters.forEach(f => {
                if (f.value != undefined && f.value !== '') {
                    searchParamsBuilder.set(f.property, f.value);
                } else if (!f.hidden) {
                    // For visible filters, remove when cleared
                    searchParamsBuilder.delete(f.property);
                } else {
                    // For hidden filters (like lastName), preserve from URL if exists
                    const currentValue = currentParams.get(f.property);
                    if (currentValue) {
                        searchParamsBuilder.set(f.property, currentValue);
                    }
                }
            });
        }

        // Update sort params
        newSortDir.forEach(s => {
            if (s.value != undefined) {
                searchParamsBuilder.set(s.property, s.direction);
            } else {
                searchParamsBuilder.delete(s.property);
            }
        });

        router.push(`${window.location.pathname}?${searchParamsBuilder.toString()}`);
      },
      [router]
    );
  
    const handleClearFilters = React.useCallback(() => {
        // Clear all filter values
        const clearedFilters = filters.map(f => ({ ...f, value: undefined }));
        
        // Clear all filters from URL
        updateSearchParams(clearedFilters, userSorts, true);
        updateMappingFilters(clearedFilters);
    }, [updateSearchParams, filters, userSorts]);
  
    const handleChange = React.useCallback(
      (property, value) => {
        let tempFilters = [ ...filters ];

        for (let ii=0; ii<tempFilters.length; ii++) {
            let f = tempFilters[ii];
            if (f.property == property) {
                f.value = value;
            }
        }

        updateSearchParams(tempFilters, userSorts);
        updateMappingFilters(tempFilters);
      },
      [updateSearchParams, filters, userSorts]
    );
  
    const handleSortChange = React.useCallback(
      (event) => {
        updateSearchParams(filters, event.target.value);
      },
      [updateSearchParams, filters]
    );
  


    // Convert searchParams to a stable string for dependency comparison
    // This prevents unnecessary re-renders when searchParams object reference changes but values don't
    const searchParamsString = React.useMemo(() => {
        return searchParams.toString();
    }, [searchParams]);

    React.useEffect(() => {
        showLoading();
        if (!readyToFetch) {
            return;
        }

        const fetchData = async () => {
            await fetchTabCounts();
            await fetchEntity();
        }

        fetchData();
    }, [tablePageData.page, tablePageData.rowsPerPage, tabFilter, readyToFetch, searchParamsString]);

    React.useEffect(() => {
        onRowsChange(visibleResultCount);
    }, [onRowsChange, visibleResultCount]);

    const filtered = filtersWithUrlValues.some((filter) => {
        const value = searchParams.get(filter.property);
        if (filter.property === 'status') {
            return value != null && value !== '' && value !== 'All' && value !== 'Active';
        }
        return value != null && value !== '';
    });

    const canRetry = loadError?.status !== 403 && loadError?.status !== 404;

    return (
        <React.Fragment>
            <TableTabs tableTabs={tableTabs} handleTabChange={handleTabChange} currentTab={currentTab} />
            {hideFilters ? null : (
              <FiltersAndSorts
                filters={filtersWithUrlValues}
                sorts={userSorts}
                handleChange={handleChange}
                handleClearFilters={handleClearFilters}
              />
            )}

            {hasSimilarResults ? (
                <Box sx={{ px: 2, py: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                    <Typography variant="body2" color="text.secondary">
                        {exactMatches.length} exact · {similarMatches.length} similar matches
                    </Typography>
                    <Button
                        aria-pressed={exactOnly}
                        onClick={() => setExactOnly((current) => !current)}
                        size="small"
                        startIcon={
                            exactOnly ? (
                                <CheckCircleIcon size={18} weight="fill" />
                            ) : (
                                <CircleIcon size={18} />
                            )
                        }
                        variant={exactOnly ? 'contained' : 'outlined'}
                        style={{
                            minHeight: isMobile ? 44 : 40,
                            height: isMobile ? 44 : 40,
                        }}
                        sx={{
                            flexShrink: 0,
                            ...(!exactOnly && {
                                '.dark &': {
                                    color: 'primary.300',
                                    borderColor: 'primary.300',
                                },
                            }),
                        }}
                    >
                        Exact only
                    </Button>
                </Box>
            ) : null}
            {hasSimilarResults && exactMatches.length === 0 ? (
                <Box
                    role="status"
                    sx={{
                        mx: 2,
                        mb: 1,
                        px: 1.5,
                        py: 1,
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        backgroundColor: '#f8fafc',
                        '.dark &': { backgroundColor: 'background.level1' },
                    }}
                >
                    <Typography variant="body2" color="text.secondary">
                        {exactOnly ? (
                            <>
                                No exact matches for &apos;{searchMatchQuery}&apos; — Exact only is on. Turn it off to see{' '}
                                {similarMatches.length} {similarMatches.length === 1 ? 'similar match' : 'similar matches'}.
                            </>
                        ) : (
                            <>
                                No exact matches for &apos;{searchMatchQuery}&apos; — showing {similarMatches.length} similar matches
                            </>
                        )}
                    </Typography>
                </Box>
            ) : null}

            {loadError ? (
                <>
                    <Box sx={{ p: 2 }}>
                        {isLoading ? <LinearProgress sx={{ mb: 1 }} /> : null}
                        <ErrorState
                            message="Couldn't load these results."
                            actionLabel="Try again"
                            onAction={canRetry ? fetchEntity : undefined}
                            actionDisabled={isLoading}
                        />
                    </Box>
                    {isMobile && mobileCardView ? React.cloneElement(mobileCardView, { rows: [] }) : null}
                </>
            ) : isLoading ? (
                isMobile && mobileCardView ? (
                    <Box sx={{ p: 3, padding: 0 }}>
                        <LinearProgress />
                    </Box>
                ) : (
                    <Box sx={{ overflowX: 'auto' }}>
                        <LoadingOrEmptyMessage rows={rows} entityFriendlyName={entityFriendlyName} columns={columns} tablePageData={tablePageData} isLoading />
                    </Box>
                )
            ) : rows.length === 0 ? (
                <>
                    <EmptyState
                        message={filtered ? 'No results match these filters.' : 'No results found.'}
                        actionLabel={filtered ? 'Clear filters' : undefined}
                        onAction={filtered ? handleClearFilters : undefined}
                    />
                    {isMobile && mobileCardView ? React.cloneElement(mobileCardView, { rows: [] }) : null}
                </>
            ) : displayedRows.length === 0 ? null : (
            isMobile && mobileCardView ? (
                <>
                {React.cloneElement(mobileCardView, { rows: displayedRows })}
                </>
            ) : (
                <Box sx={{ overflowX: 'auto' }}>
                    <DataTable 
                        columns={columns} 
                    rows={displayedRows}
                        stickyHeader={stickyHeader}
                        hover={true}
                    renderRowDivider={(row) => row.searchSectionDivider ? (
                        <Stack
                            direction={{ xs: 'column', sm: 'row' }}
                            spacing={{ xs: 0.25, sm: 1.5 }}
                            sx={{ px: 2, py: 1, alignItems: { sm: 'center' }, flexWrap: 'wrap' }}
                        >
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                Similar matches ({row.similarCount})
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                Close spelling or phonetic matches
                            </Typography>
                        </Stack>
                    ) : null}
                        onClick={(event, row) => {
                            // Navigate to detail page based on row type
                            if (row.type === 'Veteran') {
                                const detailUrl = paths.main.veterans.details(row.id);
                                router.push(detailUrl);
                            } else if (row.type === 'Guardian') {
                                const detailUrl = paths.main.guardians.details(row.id);
                                router.push(detailUrl);
                            }
                        }}
                    />
                </Box>
            ))}
            
            {!hidePagination && !loadError && rows.length > 0 && (
                <>
                    <Divider/>
                    <TablePagination       
                        component="div"
                        count={tablePageData.count}
                        onPageChange={onPageChange}
                        onRowsPerPageChange={onRowsPerPageChange}
                        page={tablePageData.page}
                        rowsPerPage={tablePageData.rowsPerPage}
                        rowsPerPageOptions={[5, 10, 25, 50]} />
                </>
            )}
        </React.Fragment>
    );

}

Table.propTypes = {
  rows: PropTypes.array,
  filters: PropTypes.array
}