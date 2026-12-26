import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { useIntl } from "react-intl";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { AppButton } from "../../components/AppButton";
import { TitleText } from "../../components/TitleText";
import { TopBarContainer } from "../../components/TopBarContainer";
import { useHistory } from "../../lib/app-store";
import {
  CARD_BORDER_RADIUS,
  CARD_PADDING,
  SCREEN_PADDING_HORIZONTAL,
  SPACING,
  TOP_BAR,
} from "../../lib/layout-constants";
import { colors } from "../../lib/theme";

const weekDayKeys = [
  "home.weekday.mon",
  "home.weekday.tue",
  "home.weekday.wed",
  "home.weekday.thu",
  "home.weekday.fri",
  "home.weekday.sat",
  "home.weekday.sun",
] as const;

export default function HomeTab() {
  const router = useRouter();
  const intl = useIntl();
  const { width } = useWindowDimensions();
  const history = useHistory();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  const calendarHorizontalPadding = CARD_PADDING;
  const daysRowWidth =
    width - SCREEN_PADDING_HORIZONTAL * 2 - calendarHorizontalPadding * 2;
  const dayCellSize = Math.floor(daysRowWidth / 7);

  const checkedDays = useMemo(() => {
    const set = new Set<string>();
    history.forEach((item) => {
      const date = new Date(item.createdAt);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      set.add(key);
    });
    return set;
  }, [history]);

  const todayKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`;
  const todayDoneCount = useMemo(() => {
    return history.filter((item) => {
      const date = new Date(item.createdAt);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      return key === todayKey;
    }).length;
  }, [history, todayKey]);

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = [];

    const startDay = (firstDay.getDay() + 6) % 7;
    for (let i = 0; i < startDay; i++) {
      days.push(null);
    }

    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push(i);
    }

    return days;
  };

  const isToday = (day: number | null) => {
    if (!day) return false;
    const today = new Date();
    return (
      day === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear()
    );
  };

  const isSelected = (day: number | null) => {
    if (!day) return false;
    return (
      day === selectedDate.getDate() &&
      currentDate.getMonth() === selectedDate.getMonth() &&
      currentDate.getFullYear() === selectedDate.getFullYear()
    );
  };

  const isChecked = (day: number | null) => {
    if (!day) return false;
    const key = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return checkedDays.has(key);
  };

  const changeMonth = (delta: number) => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + delta, 1),
    );
  };

  const goToToday = () => {
    const today = new Date();
    setCurrentDate(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(today);
  };

  const days = getDaysInMonth(currentDate);

  return (
    <View style={styles.container}>
      {/* 日历头部 */}
      <TopBarContainer topSpacing={SPACING.md}>
        <View style={styles.calendarHeader}>
          <TouchableOpacity
            onPress={() => changeMonth(-1)}
            style={styles.navButton}
          >
            <Ionicons name="chevron-back" size={24} color={colors.primary} />
          </TouchableOpacity>
          <TitleText variant="level1" style={styles.monthTitle}>
            {intl.formatMessage(
              { id: "home.monthLabel" },
              {
                year: currentDate.getFullYear(),
                month: currentDate.getMonth() + 1,
              },
            )}
          </TitleText>
          <TouchableOpacity
            onPress={() => changeMonth(1)}
            style={styles.navButton}
          >
            <Ionicons name="chevron-forward" size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </TopBarContainer>

      {/* 日历主体 */}
      <View style={styles.calendarContainer}>
        <View style={styles.weekDaysRow}>
          {weekDayKeys.map((dayKey) => (
            <Text key={dayKey} style={styles.weekDayText}>
              {intl.formatMessage({ id: dayKey })}
            </Text>
          ))}
        </View>

        <ScrollView contentContainerStyle={styles.daysGrid}>
          {days.map((day, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.dayCell,
                {
                  width: dayCellSize,
                  height: dayCellSize,
                  borderRadius: dayCellSize / 2,
                },
                isChecked(day) && styles.checkedDay,
                isSelected(day) && styles.selectedDay,
                isToday(day) && styles.today,
              ]}
              onPress={() => {
                if (day) {
                  setSelectedDate(
                    new Date(
                      currentDate.getFullYear(),
                      currentDate.getMonth(),
                      day,
                    ),
                  );
                }
              }}
              disabled={!day}
            >
              {day && (
                <Text
                  style={[
                    styles.dayText,
                    (isSelected(day) || (isToday(day) && isChecked(day))) && styles.selectedDayText,
                    isToday(day) && !isSelected(day) && !isChecked(day) && styles.todayText,
                  ]}
                >
                  {day}
                </Text>
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.legendContainer}>
          {todayDoneCount > 0 ? (
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.checkedDot]} />
              <Text style={styles.legendText}>
                {intl.formatMessage({ id: "home.legend.checked" })}
              </Text>
            </View>
          ) : (
            <View style={styles.legendItem}>
              <View style={styles.legendDot} />
              <Text style={styles.legendText}>
                {intl.formatMessage({ id: "home.legend.unchecked" })}
              </Text>
            </View>
          )}
          <TouchableOpacity style={styles.legendItem} onPress={goToToday}>
            <View style={[styles.legendDot, styles.todayDot]} />
            <Text style={styles.legendText}>
              {intl.formatMessage({ id: "common.today" })}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 底部操作区 */}
      <View style={styles.contentContainer}>
        <Text
          style={styles.statusText}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
        >
          {todayDoneCount > 0
            ? intl.formatMessage(
                { id: "home.status.todayDone" },
                { count: todayDoneCount },
              )
            : intl.formatMessage({ id: "home.status.todayNotDone" })}
        </Text>

        <AppButton
          title={intl.formatMessage({ id: "home.actions.practice" })}
          onPress={() => router.push("/practice")}
        />

        <AppButton
          title={intl.formatMessage({ id: "home.actions.editPlan" })}
          variant="secondary"
          onPress={() => router.push("/settings")}
          style={styles.secondaryButtonSpacing}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  calendarHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: TOP_BAR.paddingHorizontal,
    paddingBottom: TOP_BAR.paddingBottom,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card.background,
    justifyContent: "center",
    alignItems: "center",
  },
  monthTitle: {
    textAlign: "center",
    color: colors.text.primary,
  },
  calendarContainer: {
    backgroundColor: colors.card.background,
    marginHorizontal: SCREEN_PADDING_HORIZONTAL,
    borderRadius: CARD_BORDER_RADIUS + 4,
    padding: CARD_PADDING,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  weekDaysRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: SPACING.md,
  },
  weekDayText: {
    fontSize: 14,
    fontFamily: "font-bold",
    color: colors.text.muted,
    width: 40,
    textAlign: "center",
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
  },
  dayCell: {
    justifyContent: "center",
    alignItems: "center",
    marginVertical: SPACING.xs,
    backgroundColor: colors.background,
  },
  selectedDay: {
    backgroundColor: colors.primary,
    borderRadius: 999,
  },
  today: {
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: 999,
  },
  checkedDay: {
    backgroundColor: colors.primaryLight,
    borderRadius: 999,
  },
  dayText: {
    fontSize: 16,
    fontFamily: "font-regular",
    color: colors.text.primary,
  },
  selectedDayText: {
    color: colors.text.light,
    fontFamily: "font-bold",
  },
  todayText: {
    fontFamily: "font-bold",
    color: colors.primary,
  },
  legendContainer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 28,
    marginTop: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: colors.card.border,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  checkedDot: {
    backgroundColor: colors.primary,
    borderWidth: 0,
  },
  todayDot: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  legendText: {
    fontSize: 13,
    fontFamily: "font-regular",
    color: colors.text.secondary,
  },
  contentContainer: {
    alignItems: "center",
    paddingHorizontal: SCREEN_PADDING_HORIZONTAL + 20,
    marginTop: SPACING.xxl,
  },
  statusText: {
    fontSize: 20,
    fontFamily: "font-bold",
    color: colors.text.primary,
    marginBottom: SPACING.xl,
    textAlign: "center",
    width: "100%",
  },
  secondaryButtonSpacing: {
    marginTop: SPACING.md,
  },
});
