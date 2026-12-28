// Temporary enrollment-only sketch. Run on the RFID node before normal firmware;
// read opaque card UID in USB serial monitor, enroll alias and UID in supervisor UI.
// Do not use legal names or leave this debugging sketch running during use.
#include <SPI.h>
#include <MFRC522.h>
MFRC522 reader(27,26);
void setup(){Serial.begin(115200);SPI.begin(18,19,23,27);reader.PCD_Init();Serial.println("Enrollment: tap one classroom badge.");}
void loop(){if(reader.PICC_IsNewCardPresent()&&reader.PICC_ReadCardSerial()){for(byte i=0;i<reader.uid.size;i++){if(reader.uid.uidByte[i]<16)Serial.print("0");Serial.print(reader.uid.uidByte[i],HEX);}Serial.println();reader.PICC_HaltA();reader.PCD_StopCrypto1();}delay(20);}
