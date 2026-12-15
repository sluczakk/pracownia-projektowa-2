FROM eclipse-temurin:21-jdk

WORKDIR /app

# archiwum klas kompilatora (AppCDS) - javac nie laduje tysiecy klas od zera
# przy kazdym uruchomieniu, tylko mapuje je z gotowego pliku
RUN mkdir -p /opt/cds && cd /tmp && \
    echo 'public class Main{public static void main(String[] a){System.out.println(1);}}' > Main.java && \
    javac -J-XX:ArchiveClassesAtExit=/opt/cds/javac.jsa -J-XX:TieredStopAtLevel=1 -J-XX:+UseSerialGC -g:none -d /tmp Main.java && \
    rm -f /tmp/Main.java /tmp/Main.class && \
    chmod -R a+rX /opt/cds

RUN useradd -m runner
USER runner