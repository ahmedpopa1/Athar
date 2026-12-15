
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

const hijriFormatter = new Intl.DateTimeFormat(
  'ar-SA-u-ca-islamic-umalqura',
  {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }
);

const hijriPartsFormatter = new Intl.DateTimeFormat(
  'ar-SA-u-ca-islamic-umalqura-nu-latn',
  {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }
);

const monthFormatter = new Intl.DateTimeFormat(
  'ar-SA-u-ca-islamic-umalqura',
  {
    month: 'long',
    year: 'numeric',
  }
);

const gregorianFormatter = new Intl.DateTimeFormat('ar-EG', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const WEEKDAYS = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

function getHijriParts(date: Date) {
  const parts = hijriPartsFormatter.formatToParts(date);

  const day = Number(
    parts.find(part => part.type === 'day')?.value
  );

  const month =
    parts.find(part => part.type === 'month')?.value ?? '';

  const year =
    parts.find(part => part.type === 'year')?.value ?? '';

  return { day, month, year };
}

function getMonthKey(date: Date) {
  const { month, year } = getHijriParts(date);
  return `${month}-${year}`;
}

function shiftDate(date: Date, amount: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

// الحصول على يوم 15 من الشهر الهجري المطلوب.
function moveHijriMonth(date: Date, amount: number) {
  let cursor = new Date(date);
  cursor.setDate(15);

  if (amount === 0) return cursor;

  const direction = amount > 0 ? 1 : -1;

  for (let i = 0; i < Math.abs(amount); i++) {
    const currentMonthKey = getMonthKey(cursor);
    let safety = 0;

    do {
      cursor = shiftDate(cursor, direction);
      safety++;
    } while (
      getMonthKey(cursor) === currentMonthKey &&
      safety < 35
    );

    safety = 0;

    while (
      getHijriParts(cursor).day !== 15 &&
      safety < 20
    ) {
      cursor = shiftDate(cursor, direction);
      safety++;
    }
  }

  return cursor;
}

// الوصول لأول يوم في الشهر الهجري.
function getMonthStart(date: Date) {
  let cursor = new Date(date);
  const monthKey = getMonthKey(cursor);
  let safety = 0;

  while (safety < 35) {
    const previousDay = shiftDate(cursor, -1);

    if (getMonthKey(previousDay) !== monthKey) {
      break;
    }

    cursor = previousDay;
    safety++;
  }

  return cursor;
}

export default function CalendarScreen() {
  const [today, setToday] = useState(() => new Date());

  const [displayedMonth, setDisplayedMonth] = useState(
    () => new Date()
  );

  const [selectedDate, setSelectedDate] = useState(
    () => new Date()
  );

  // تحديث تاريخ اليوم تلقائيًا.
  useEffect(() => {
    const timer = setInterval(() => {
      const currentDate = new Date();

      setToday(currentDate);
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  const monthKey = getMonthKey(displayedMonth);

  const calendarDays = useMemo(() => {
    const days: (Date | null)[] = [];

    const firstDay = getMonthStart(displayedMonth);
    const firstWeekday = firstDay.getDay();

    for (let i = 0; i < firstWeekday; i++) {
      days.push(null);
    }

    let current = new Date(firstDay);
    let safety = 0;

    while (
      getMonthKey(current) === monthKey &&
      safety < 31
    ) {
      days.push(new Date(current));
      current = shiftDate(current, 1);
      safety++;
    }

    return days;
  }, [displayedMonth, monthKey]);

  function changeMonth(amount: number) {
    const nextMonth = moveHijriMonth(
      displayedMonth,
      amount
    );

    setDisplayedMonth(nextMonth);
    setSelectedDate(getMonthStart(nextMonth));
  }

  function goToToday() {
    const currentDate = new Date();

    setToday(currentDate);
    setDisplayedMonth(currentDate);
    setSelectedDate(currentDate);
  }

  const isCurrentMonth =
    getMonthKey(displayedMonth) === getMonthKey(today);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.logo}>أثَر</Text>
          <Text style={styles.title}>التقويم</Text>
          <Text style={styles.subtitle}>
            اعرف التاريخ الهجري والميلادي بسهولة
          </Text>
        </View>

        {/* تاريخ اليوم */}
        <View style={styles.todayCard}>
          <View style={styles.todayTopRow}>
            <Text style={styles.todaySmallLabel}>
              تاريخ اليوم
            </Text>

            <View style={styles.todayBadge}>
              <Text style={styles.todayBadgeText}>
                اليوم
              </Text>
            </View>
          </View>

          <Text style={styles.todayHijri}>
            {hijriFormatter.format(today)}
          </Text>

          <Text style={styles.todayGregorian}>
            {gregorianFormatter.format(today)}
          </Text>
        </View>

        {/* التقويم */}
        <View style={styles.calendarCard}>
          <Text style={styles.sectionTitle}>
            التقويم الهجري
          </Text>

          {/* التنقل بين الشهور */}
          <View style={styles.monthNavigation}>
            <TouchableOpacity
              style={styles.monthButton}
              onPress={() => changeMonth(-1)}
              activeOpacity={0.7}
            >
              <Text style={styles.monthButtonArrow}>‹</Text>
              <Text style={styles.monthButtonText}>
                السابق
              </Text>
            </TouchableOpacity>

            <View style={styles.monthTitleContainer}>
              <Text style={styles.monthTitle}>
                {monthFormatter.format(displayedMonth)}
              </Text>

              {isCurrentMonth && (
                <Text style={styles.currentMonthLabel}>
                  الشهر الحالي
                </Text>
              )}
            </View>

            <TouchableOpacity
              style={styles.monthButton}
              onPress={() => changeMonth(1)}
              activeOpacity={0.7}
            >
              <Text style={styles.monthButtonText}>
                التالي
              </Text>
              <Text style={styles.monthButtonArrow}>›</Text>
            </TouchableOpacity>
          </View>

          {/* أيام الأسبوع */}
          <View style={styles.weekRow}>
            {WEEKDAYS.map(day => (
              <View key={day} style={styles.weekdayCell}>
                <Text style={styles.weekday}>
                  {day}
                </Text>
              </View>
            ))}
          </View>

          {/* الأيام */}
          <View style={styles.daysGrid}>
            {calendarDays.map((date, index) => {
              if (!date) {
                return (
                  <View
                    key={`empty-${index}`}
                    style={styles.dayCell}
                  />
                );
              }

              const hijriDay = getHijriParts(date).day;

              const isToday =
                date.toDateString() === today.toDateString();

              const isSelected =
                date.toDateString() ===
                selectedDate.toDateString();

              return (
                <TouchableOpacity
                  key={date.toDateString()}
                  style={[
                    styles.dayCell,
                    isToday && styles.todayDay,
                    isSelected && styles.selectedDay,
                  ]}
                  activeOpacity={0.7}
                  onPress={() => setSelectedDate(date)}
                >
                  <Text
                    style={[
                      styles.dayNumber,
                      isToday && !isSelected && styles.todayText,
                      isSelected && styles.selectedDayText,
                    ]}
                  >
                    {Number.isFinite(hijriDay)
                      ? hijriDay
                      : '—'}
                  </Text>

                  <Text
                    style={[
                      styles.gregorianDay,
                      isSelected &&
                        styles.selectedGregorianDay,
                    ]}
                  >
                    {date.getDate()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* دليل الألوان */}
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={styles.todayDot} />
              <Text style={styles.legendText}>اليوم</Text>
            </View>

            <View style={styles.legendItem}>
              <View style={styles.selectedDot} />
              <Text style={styles.legendText}>
                التاريخ المحدد
              </Text>
            </View>
          </View>
        </View>

        {/* تفاصيل التاريخ المحدد */}
        <View style={styles.selectedCard}>
          <Text style={styles.selectedLabel}>
            التاريخ الذي اخترته
          </Text>

          <Text style={styles.selectedHijri}>
            {hijriFormatter.format(selectedDate)}
          </Text>

          <View style={styles.dateDivider} />

          <Text style={styles.selectedGregorian}>
            {gregorianFormatter.format(selectedDate)}
          </Text>

          <Text style={styles.selectedHint}>
            التاريخ الهجري والميلادي المقابل
          </Text>
        </View>

        {/* العودة لليوم */}
        <TouchableOpacity
          style={styles.todayButton}
          activeOpacity={0.8}
          onPress={goToToday}
        >
          <Text style={styles.todayButtonText}>
            ↻ العودة إلى اليوم
          </Text>
        </TouchableOpacity>

        <Text style={styles.note}>
          يعتمد التقويم على حساب أم القرى، وقد يختلف
          التاريخ عن التقويم المعتمد محليًا في بعض البلدان.
        </Text>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            أثَر | ATHAR
          </Text>

          <Text style={styles.developer}>
            Developed by Ahmed Mahmoud
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#071D18',
  },

  content: {
    padding: 20,
    paddingTop: 55,
    paddingBottom: 40,
  },

  header: {
    alignItems: 'center',
    marginBottom: 25,
  },

  logo: {
    color: '#E8C36A',
    fontSize: 34,
    fontWeight: 'bold',
  },

  title: {
    color: '#F8F4E9',
    fontSize: 25,
    fontWeight: 'bold',
    marginTop: 8,
  },

  subtitle: {
    color: '#A9B9AE',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 7,
  },

  todayCard: {
    backgroundColor: '#183D32',
    borderRadius: 20,
    padding: 20,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: '#B99445',
  },

  todayTopRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  todaySmallLabel: {
    color: '#A9B9AE',
    fontSize: 13,
  },

  todayBadge: {
    backgroundColor: '#B99445',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },

  todayBadgeText: {
    color: '#071D18',
    fontSize: 11,
    fontWeight: 'bold',
  },

  todayHijri: {
    color: '#E8C36A',
    fontSize: 23,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 20,
  },

  todayGregorian: {
    color: '#F8F4E9',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 10,
  },

  calendarCard: {
    backgroundColor: '#102B25',
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: '#294B3D',
  },

  sectionTitle: {
    color: '#F2D58A',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'right',
    marginBottom: 20,
  },

  monthNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },

  monthButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#183D32',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
    minWidth: 76,
    gap: 4,
  },

  monthButtonText: {
    color: '#E8C36A',
    fontSize: 12,
    fontWeight: 'bold',
  },

  monthButtonArrow: {
    color: '#E8C36A',
    fontSize: 20,
    lineHeight: 22,
  },

  monthTitleContainer: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 5,
  },

  monthTitle: {
    color: '#E8C36A',
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  currentMonthLabel: {
    color: '#A9B9AE',
    fontSize: 10,
    marginTop: 5,
  },

  weekRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },

  weekdayCell: {
    width: '14.2857%',
    alignItems: 'center',
    justifyContent: 'center',
  },

  weekday: {
    color: '#A9B9AE',
    fontSize: 10,
  },

  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  dayCell: {
    width: '14.2857%',
    height: 55,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    marginBottom: 5,
  },

  dayNumber: {
    color: '#F8F4E9',
    fontSize: 16,
    fontWeight: 'bold',
  },

  gregorianDay: {
    color: '#71877B',
    fontSize: 10,
    marginTop: 4,
  },

  selectedGregorianDay: {
    color: '#071D18',
  },

  selectedDay: {
    backgroundColor: '#E8C36A',
  },

  selectedDayText: {
    color: '#071D18',
  },

  todayDay: {
    borderWidth: 1.5,
    borderColor: '#E8C36A',
  },

  todayText: {
    color: '#E8C36A',
  },

  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 22,
    marginTop: 18,
  },

  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  todayDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#E8C36A',
  },

  selectedDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#E8C36A',
  },

  legendText: {
    color: '#A9B9AE',
    fontSize: 11,
  },

  selectedCard: {
    backgroundColor: '#102B25',
    borderRadius: 18,
    padding: 20,
    marginTop: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#294B3D',
  },

  selectedLabel: {
    color: '#A9B9AE',
    fontSize: 13,
  },

  selectedHijri: {
    color: '#E8C36A',
    fontSize: 21,
    fontWeight: 'bold',
    marginTop: 13,
    textAlign: 'center',
  },

  dateDivider: {
    width: '65%',
    height: 1,
    backgroundColor: '#294B3D',
    marginVertical: 15,
  },

  selectedGregorian: {
    color: '#F8F4E9',
    fontSize: 15,
  },

  selectedHint: {
    color: '#71877B',
    fontSize: 11,
    marginTop: 8,
  },

  todayButton: {
    backgroundColor: '#B99445',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    marginTop: 18,
  },

  todayButtonText: {
    color: '#071D18',
    fontSize: 15,
    fontWeight: 'bold',
  },

  note: {
    color: '#71877B',
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 20,
  },

  footer: {
    alignItems: 'center',
    marginTop: 25,
  },

  footerText: {
    color: '#D6B45F',
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 3,
  },

  developer: {
    color: '#71877B',
    fontSize: 11,
    marginTop: 9,
    letterSpacing: 1,
  },
});
