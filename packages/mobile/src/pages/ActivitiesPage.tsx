import React, { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Plus, Search, SlidersHorizontal } from 'lucide-react-native';
import { AppHeader } from '../components/AppHeader';
import { ActivityCard } from '../components/ActivityCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ChipRow, SectionHeader } from '../components/ui/Controls';
import { Screen } from '../components/ui/Screen';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States';
import { useActivities, useCategories } from '../hooks/useActivities';
import { useUnreadNotificationCount } from '../hooks/useNotifications';
import { useDebouncedValue } from '../lib/useDebouncedValue';
import type { ActivityFilters } from '../types';

const PAGE_SIZE = 10;

export const ActivitiesPage = () => {
  const navigation = useNavigation<any>();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const debouncedSearch = useDebouncedValue(search, 350);
  const unreadQuery = useUnreadNotificationCount();
  const categoriesQuery = useCategories();

  const filters = useMemo<ActivityFilters>(
    () => ({
      page,
      limit: PAGE_SIZE,
      ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
      ...(selectedCategory ? { category: selectedCategory } : {}),
      ...(status ? { status } : {}),
    }),
    [page, debouncedSearch, selectedCategory, status]
  );

  const activitiesQuery = useActivities(filters);
  const data = activitiesQuery.data;
  const activities = data?.data ?? [];
  const meta = data?.meta;

  const categories = categoriesQuery.data ?? [];

  const resetPage = () => setPage(1);

  const refresh = () => {
    void activitiesQuery.refetch();
    void categoriesQuery.refetch();
    void unreadQuery.refetch();
  };

  return (
    <Screen scroll refreshing={activitiesQuery.isRefetching} onRefresh={refresh}>
      <AppHeader
        title="Explore"
        subtitle="Find activities and meet your neighbours"
        onNotifications={() => navigation.navigate('Notifications')}
        unreadCount={unreadQuery.data ?? 0}
        right={
          <Pressable
            onPress={() => navigation.navigate('CreateActivity')}
            hitSlop={8}
            className="w-10 h-10 rounded-full bg-sky-500 items-center justify-center"
          >
            <Plus size={20} color="#ffffff" />
          </Pressable>
        }
      />

      <View className="flex-row items-center bg-white border border-slate-200 rounded-xl px-3 mb-3">
        <Search size={17} color="#64748b" />
        <TextInput
          value={search}
          onChangeText={(value) => {
            setSearch(value);
            resetPage();
          }}
          placeholder="Search activities"
          placeholderTextColor="#94a3b8"
          className="flex-1 py-2.5 px-2 text-slate-900"
          autoCapitalize="none"
          returnKeyType="search"
        />
        <Pressable onPress={() => setShowFilters((current) => !current)} hitSlop={8}>
          <SlidersHorizontal size={18} color={showFilters ? '#0284c7' : '#64748b'} />
        </Pressable>
      </View>

      {showFilters ? (
        <Card className="mb-3">
          <Text className="text-xs font-semibold text-slate-500 mb-2">STATUS</Text>
          <View className="flex-row flex-wrap">
            {[
              { value: '', label: 'Any' },
              { value: 'open', label: 'Open' },
              { value: 'full', label: 'Full' },
              { value: 'completed', label: 'Completed' },
              { value: 'cancelled', label: 'Cancelled' },
            ].map((option) => (
              <Pressable
                key={option.value || 'any'}
                onPress={() => {
                  setStatus(option.value);
                  resetPage();
                }}
                className={`px-3 py-1.5 rounded-full border mr-2 mb-2 ${
                  status === option.value
                    ? 'bg-sky-500 border-sky-500'
                    : 'bg-white border-slate-200'
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    status === option.value ? 'text-white' : 'text-slate-600'
                  }`}
                >
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </Card>
      ) : null}

      <View className="mb-3">
        <Text className="text-xs font-semibold text-slate-500 mb-2">CATEGORY</Text>
        <ChipRow
          options={categories.map((category) => category.name)}
          value={
            categories.find((category) => category._id === selectedCategory)?.name ?? ''
          }
          allLabel="All"
          onChange={(name) => {
            const category = categories.find((item) => item.name === name);
            setSelectedCategory(category?._id ?? '');
            resetPage();
          }}
        />
      </View>

      <SectionHeader
        title={debouncedSearch ? `Results for “${debouncedSearch}”` : 'All activities'}
      />
      {activitiesQuery.isLoading ? (
        <LoadingState label="Loading activities…" />
      ) : activitiesQuery.isError ? (
        <ErrorState
          message="We could not load activities."
          onRetry={() => void activitiesQuery.refetch()}
        />
      ) : activities.length === 0 ? (
        <EmptyState
          title="No activities found"
          message={
            debouncedSearch || selectedCategory || status
              ? 'Try clearing your search or filters.'
              : 'Be the first to create an activity in your neighbourhood.'
          }
          actionLabel={
            debouncedSearch || selectedCategory || status ? 'Clear filters' : 'Create activity'
          }
          onAction={() => {
            if (debouncedSearch || selectedCategory || status) {
              setSearch('');
              setSelectedCategory('');
              setStatus('');
              setPage(1);
            } else {
              navigation.navigate('CreateActivity');
            }
          }}
        />
      ) : (
        <>
          <View className="flex-row items-center justify-between mb-2">
            <Badge variant="default">{meta?.total ?? activities.length} activities</Badge>
            {meta ? (
              <Text className="text-xs text-slate-500">
                Page {meta.page} of {meta.pages || 1}
              </Text>
            ) : null}
          </View>

          {activities.map((activity) => (
            <ActivityCard
              key={activity._id}
              activity={activity}
              onPress={() => navigation.navigate('ActivityDetail', { id: activity._id })}
            />
          ))}

          <View className="flex-row items-center justify-between mt-1">
            <Button
              title="Previous"
              variant="outline"
              size="sm"
              disabled={!meta?.hasPrev}
              onPress={() => setPage((current) => Math.max(1, current - 1))}
            />
            <Button
              title="Next"
              variant="outline"
              size="sm"
              disabled={!meta?.hasNext}
              onPress={() => setPage((current) => current + 1)}
            />
          </View>
        </>
      )}
    </Screen>
  );
};
