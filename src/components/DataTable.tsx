import { useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Pencil, Trash2, Search, ArrowUpDown, ArrowUp, ArrowDown, Filter, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

interface Column<T> {
  key: keyof T | string;
  label: string;
  render?: (item: T) => React.ReactNode;
  sortable?: boolean;
  filterable?: boolean;
  filterOptions?: { label: string; value: string }[];
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => void;
  searchKeys?: (keyof T)[];
  actions?: (item: T) => React.ReactNode;
  selectable?: boolean;
  selectedItems?: T[];
  onSelectionChange?: (items: T[]) => void;
  bulkActions?: React.ReactNode;
  onFiltersChange?: (filters: Record<string, string[]>) => void;
}

export function DataTable<T extends { id: string }>({
  data,
  columns,
  onEdit,
  onDelete,
  searchKeys,
  actions,
  selectable = false,
  selectedItems = [],
  onSelectionChange,
  bulkActions,
  onFiltersChange,
}: DataTableProps<T>) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortColumn, setSortColumn] = useState<keyof T | string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [filters, setFilters] = useState<Record<string, string[]>>({});

  const isSelected = (item: T) => selectedItems.some((selected) => selected.id === item.id);
  const isAllSelected = data.length > 0 && data.every((item) => isSelected(item));

  const handleSelectAll = () => {
    if (isAllSelected) {
      onSelectionChange?.([]);
    } else {
      onSelectionChange?.(processedData);
    }
  };

  const handleSelectItem = (item: T) => {
    if (isSelected(item)) {
      onSelectionChange?.(selectedItems.filter((selected) => selected.id !== item.id));
    } else {
      onSelectionChange?.([...selectedItems, item]);
    }
  };

  const handleSort = (columnKey: keyof T | string) => {
    if (sortColumn === columnKey) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(columnKey);
      setSortDirection('asc');
    }
  };

  const handleFilterChange = (columnKey: string, value: string) => {
    setFilters(prev => {
      const currentValues = prev[columnKey] || [];
      const isSelected = currentValues.includes(value);
      
      let newFilters;
      if (isSelected) {
        // Remove value from array
        const newValues = currentValues.filter(v => v !== value);
        if (newValues.length === 0) {
          newFilters = { ...prev };
          delete newFilters[columnKey];
        } else {
          newFilters = {
            ...prev,
            [columnKey]: newValues
          };
        }
      } else {
        // Add value to array
        newFilters = {
          ...prev,
          [columnKey]: [...currentValues, value]
        };
      }
      
      onFiltersChange?.(newFilters);
      return newFilters;
    });
  };

  const clearFilters = () => {
    setFilters({});
    onFiltersChange?.({});
  };

  const activeFilterCount = Object.keys(filters).filter(key => filters[key] && filters[key].length > 0).length;

  let processedData = data.filter((item) => {
    // Apply search filter
    if (searchTerm && searchKeys) {
      const matchesSearch = searchKeys.some((key) => {
        const value = item[key];
        if (typeof value === 'string') {
          return value.toLowerCase().includes(searchTerm.toLowerCase());
        }
        return false;
      });
      if (!matchesSearch) return false;
    }
    
    // Apply column filters
    for (const [columnKey, filterValues] of Object.entries(filters)) {
      if (filterValues && filterValues.length > 0) {
        const itemValue = item[columnKey as keyof T];
        if (!filterValues.includes(String(itemValue))) {
          return false;
        }
      }
    }
    
    return true;
  });

  // Apply sorting
  if (sortColumn) {
    processedData = [...processedData].sort((a, b) => {
      const aValue = a[sortColumn as keyof T];
      const bValue = b[sortColumn as keyof T];
      
      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;
      
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortDirection === 'asc' 
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }
      
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
      }
      
      return 0;
    });
  }

  return (
    <div className="space-y-4">
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          {searchKeys && (
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          )}
          
          {columns.some(col => col.filterable) && (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="icon" className="relative">
                  <Filter className="h-4 w-4" />
                  {activeFilterCount > 0 && (
                    <Badge 
                      variant="destructive" 
                      className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs"
                    >
                      {activeFilterCount}
                    </Badge>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80" align="end">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">Filters</h4>
                    {activeFilterCount > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={clearFilters}
                        className="h-8 px-2"
                      >
                        Clear all
                      </Button>
                    )}
                  </div>
                  <Separator />
                  <div className="space-y-4 max-h-[400px] overflow-y-auto">
                    {columns.filter(col => col.filterable).map((column) => (
                      <div key={String(column.key)} className="space-y-2">
                        <Label className="text-sm font-medium">{column.label}</Label>
                        <div className="space-y-2">
                          {column.filterOptions?.map((option) => (
                            <div key={option.value} className="flex items-center space-x-2">
                              <Checkbox
                                id={`${String(column.key)}-${option.value}`}
                                checked={(filters[String(column.key)] || []).includes(option.value)}
                                onCheckedChange={() => handleFilterChange(String(column.key), option.value)}
                              />
                              <label
                                htmlFor={`${String(column.key)}-${option.value}`}
                                className="text-sm cursor-pointer flex-1"
                              >
                                {option.label}
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          )}
          
          {selectable && selectedItems.length > 0 && bulkActions && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                {selectedItems.length} selected
              </span>
              {bulkActions}
            </div>
          )}
        </div>
        
        {activeFilterCount > 0 && (
          <div className="flex gap-2 flex-wrap">
            {Object.entries(filters).flatMap(([columnKey, values]) => {
              const column = columns.find(col => String(col.key) === columnKey);
              return values.map(value => {
                const option = column?.filterOptions?.find(opt => opt.value === value);
                if (!option) return null;
                return (
                  <Badge key={`${columnKey}-${value}`} variant="secondary" className="gap-1">
                    {column?.label}: {option.label}
                    <X
                      className="h-3 w-3 cursor-pointer"
                      onClick={() => handleFilterChange(columnKey, value)}
                    />
                  </Badge>
                );
              });
            })}
          </div>
        )}
      </div>
      
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {selectable && (
                <TableHead className="w-12">
                  <Checkbox
                    checked={isAllSelected}
                    onCheckedChange={handleSelectAll}
                    aria-label="Select all"
                  />
                </TableHead>
              )}
              {columns.map((column) => (
                <TableHead key={String(column.key)}>
                  {column.sortable ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-3 h-8"
                      onClick={() => handleSort(column.key)}
                    >
                      {column.label}
                      {sortColumn === column.key ? (
                        sortDirection === 'asc' ? (
                          <ArrowUp className="ml-2 h-4 w-4" />
                        ) : (
                          <ArrowDown className="ml-2 h-4 w-4" />
                        )
                      ) : (
                        <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
                      )}
                    </Button>
                  ) : (
                    column.label
                  )}
                </TableHead>
              ))}
              {(onEdit || onDelete || actions) && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {processedData.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (onEdit || onDelete || actions ? 1 : 0) + (selectable ? 1 : 0)}
                  className="text-center text-muted-foreground py-8"
                >
                  No data found
                </TableCell>
              </TableRow>
            ) : (
              processedData.map((item) => (
                <TableRow key={item.id}>
                  {selectable && (
                    <TableCell>
                      <Checkbox
                        checked={isSelected(item)}
                        onCheckedChange={() => handleSelectItem(item)}
                        aria-label={`Select ${item.id}`}
                      />
                    </TableCell>
                  )}
                  {columns.map((column) => (
                    <TableCell key={String(column.key)}>
                      {column.render
                        ? column.render(item)
                        : String(item[column.key as keyof T] || '')}
                    </TableCell>
                  ))}
                  {(onEdit || onDelete || actions) && (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {actions && actions(item)}
                        {onEdit && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onEdit(item)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        )}
                        {onDelete && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onDelete(item)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
