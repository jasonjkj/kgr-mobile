import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { TitleText } from "../../components/TitleText";
import { TopBarContainer } from "../../components/TopBarContainer";
import { useHistory } from "../../lib/app-store";
import { colors } from "../../lib/theme";
import {
  SMALL_BORDER_RADIUS,
  SPACING,
  TOP_BAR,
} from "../../lib/layout-constants";

const formatDate = (dateString: string) => {
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return { date: "-", time: "-" };
  const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const time = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return { date, time };
};

export default function RecordTab() {
  const intl = useIntl();
  const history = useHistory();
  const PAGE_SIZE = 12;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [history.length]);

  const visibleHistory = useMemo(
    () => history.slice(0, visibleCount),
    [history, visibleCount],
  );
  const hasMore = visibleCount < history.length;

  const todayCount = useMemo(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = today.getMonth();
    const d = today.getDate();
    return history.filter((item) => {
      const created = new Date(item.createdAt);
      return (
        created.getFullYear() === y &&
        created.getMonth() === m &&
        created.getDate() === d
      );
    }).length;
  }, [history]);

  const weekCount = useMemo(() => {
    const now = new Date();
    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - 7);
    return history.filter((item) => new Date(item.createdAt) >= weekAgo).length;
  }, [history]);

  const renderItem = ({
    item,
    index,
  }: {
    item: (typeof visibleHistory)[0];
    index: number;
  }) => {
    const { date, time } = formatDate(item.createdAt);
    return (
      <View style={[styles.recordItem, index === 0 && styles.recordItemActive]}>
        <Text style={styles.recordText}>
          {date} {time} · {item.plan}
        </Text>
      </View>
    );
  };

  const ListHeader = () => (
    <>
      <TopBarContainer>
        <View style={styles.titleWrapper}>
          <TitleText variant="level1" style={styles.title}>
            {intl.formatMessage({ id: "record.title" })}
          </TitleText>
        </View>
      </TopBarContainer>

      <View style={styles.statsContainer}>
        <View style={[styles.statCard, styles.statCardActive]}>
          <Text style={styles.statLabel}>
            {intl.formatMessage({ id: "record.stat.today" })}
          </Text>
          <Text style={styles.statValue}>
            {intl.formatMessage(
              { id: "record.stat.count" },
              { count: todayCount },
            )}
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>
            {intl.formatMessage({ id: "record.stat.week" })}
          </Text>
          <Text style={styles.statValue}>
            {intl.formatMessage(
              { id: "record.stat.count" },
              { count: weekCount },
            )}
          </Text>
        </View>
      </View>

      <Text
        style={[styles.tipText, styles.tipTextLayout]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
      >
        {intl.formatMessage({ id: "record.tip" })}
      </Text>

      <TitleText variant="level2" style={styles.recordsTitle}>
        {intl.formatMessage({ id: "record.recordsTitle" })}
      </TitleText>
    </>
  );

  const loadMore = () => {
    if (!hasMore || isLoadingMore) return;
    setIsLoadingMore(true);
    setTimeout(() => {
      setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, history.length));
      setIsLoadingMore(false);
    }, 250);
  };

  const ListFooter = () => {
    if (!hasMore && visibleHistory.length > 0) {
      return (
        <Text style={[styles.tipText, styles.footerText]}>
          {intl.formatMessage({ id: "record.footer.allShown" })}
        </Text>
      );
    }
    if (isLoadingMore) {
      return (
        <Text style={[styles.tipText, styles.footerText]}>
          {intl.formatMessage({ id: "record.footer.loading" })}
        </Text>
      );
    }
    return null;
  };

  return (
    <View style={styles.container}>
      <FlatList
        style={styles.content}
        data={visibleHistory}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={ListHeader}
        ListFooterComponent={ListFooter}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="folder-open-outline" size={24} color="#fff" />
            <Text style={styles.emptyText}>
              {intl.formatMessage({ id: "record.empty" })}
            </Text>
          </View>
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.25}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  listContent: {
    paddingBottom: SPACING.xxl + SPACING.md,
  },
  titleWrapper: {
    paddingHorizontal: TOP_BAR.paddingHorizontal,
    paddingBottom: TOP_BAR.paddingBottom,
    alignItems: "center",
  },
  title: {
    textAlign: "center",
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: 24,
    marginBottom: SPACING.xxl + SPACING.md,
    gap: SPACING.md,
  },
  statCard: {
    width: "45%",
    aspectRatio: 1,
    backgroundColor: colors.card.background,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  statCardActive: {
    backgroundColor: colors.primary,
    borderWidth: 0,
  },
  statLabel: {
    fontSize: 18,
    fontFamily: "font-regular",
    color: colors.text.secondary,
    marginBottom: 10,
  },
  statValue: {
    fontSize: 24,
    fontFamily: "font-bold",
    color: colors.text.primary,
  },
  tipText: {
    fontSize: 14,
    fontFamily: "font-regular",
    color: colors.text.secondary,
  },
  tipTextLayout: {
    fontSize: 13,
    textAlign: "center",
    marginHorizontal: SPACING.xl + 10,
    marginBottom: SPACING.xxl + SPACING.md,
    includeFontPadding: false,
  },
  recordsTitle: {
    marginLeft: SPACING.xl + 10,
    marginBottom: SPACING.xl,
  },
  recordItem: {
    backgroundColor: colors.card.background,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: SMALL_BORDER_RADIUS,
    marginHorizontal: 24,
    marginBottom: SPACING.md,
    justifyContent: "center",
  },
  recordItemActive: {
    backgroundColor: colors.primaryLight,
  },
  recordText: {
    fontSize: 16,
    fontFamily: "font-regular",
    color: colors.text.primary,
    lineHeight: 22,
    flexShrink: 1,
  },
  emptyContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    paddingVertical: SPACING.xl,
  },
  emptyText: {
    fontSize: 16,
    fontFamily: "font-regular",
    color: colors.text.secondary,
  },
  footerText: {
    paddingVertical: 18,
    textAlign: "center",
    includeFontPadding: false,
  },
});
