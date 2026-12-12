import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

const week = [4100, 5800, 3700, 7300, 5600, 8200, 6420];
const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function App() {
  const [day, select] = useState(6);
  return (
    <ScrollView style={{backgroundColor:'#F2F6F1'}} contentContainerStyle={s.page}>
      <StatusBar style="dark" />
      <View style={s.row}>
        <Text style={s.brand}>ValeFit</Text>
        <Text style={s.badge}>SAMPLE DATA</Text>
      </View>
      <Text style={s.title}>Be well.{'\n'}Live fit.</Text>
      <View style={s.panel}>
        <Text style={s.label}>{labels[day]} · Steps</Text>
        <Text accessibilityLiveRegion="polite" style={s.value}>{week[day].toLocaleString('en-US')}</Text>
        <View style={s.row}>
          {week.map((steps, i) => (
            <Pressable key={i} accessibilityRole="button" accessibilityState={{selected:day === i}}
              accessibilityLabel={labels[i] + ', ' + steps + ' steps'}
              onPress={() => select(i)} style={s.column}>
              <View style={{width:'65%', borderRadius:12, height:steps/65,
                backgroundColor:day === i ? '#B5F879' : '#447564'}} />
              <Text style={{color:day === i ? '#B5F879' : 'white', fontSize:12}}>{labels[i]}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={s.hint}>Tap a day to see its step count.</Text>
      </View>
      <Text style={s.note}>This preview uses sample steps. ValeFit hasn’t requested Apple Health access or sent any health data.</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page:{paddingHorizontal:22,paddingTop:78,paddingBottom:50,gap:28},
  row:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap'},
  brand:{fontSize:26,letterSpacing:-1,fontWeight:'800',color:'#09664A'},
  badge:{fontSize:11,fontWeight:'700',letterSpacing:1,color:'#19674F',backgroundColor:'#DCEDE1',padding:9,borderRadius:14},
  title:{fontSize:54,lineHeight:56,fontWeight:'700',letterSpacing:-2,color:'#103F32'},
  panel:{backgroundColor:'#103F32',padding:20,borderRadius:30,gap:10},
  label:{color:'#C5E9DC',fontSize:17},
  value:{color:'white',fontSize:56,fontWeight:'600',letterSpacing:-2},
  column:{flex:1,height:165,justifyContent:'flex-end',alignItems:'center',gap:10},
  hint:{fontSize:14,color:'#C5E9DC',marginTop:10},
  note:{fontSize:15,lineHeight:22,color:'#49645B'}
});
