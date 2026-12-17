#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
classpath_file="$root/target/classpath.txt"

export JAVA_HOME="$(/usr/libexec/java_home -v 21)"

mvn -q -f "$root/pom.xml" compile

if [ ! -f "$classpath_file" ] || [ "$root/pom.xml" -nt "$classpath_file" ]; then
  mvn -q -f "$root/pom.xml" dependency:build-classpath \
    -Dmdep.outputFile="$classpath_file" -Dmdep.includeScope=runtime
fi

exec "$JAVA_HOME/bin/java" \
  -Dorg.slf4j.simpleLogger.defaultLogLevel=error \
  -cp "$root/target/classes:$(cat "$classpath_file")" \
  esign.demo.validator.Main "$@"
