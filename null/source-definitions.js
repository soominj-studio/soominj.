// Concise technical definitions. The artwork is open to interpretation.
window.NULL_SOURCE_DEFINITIONS = [
  {
    en: "A memory leak occurs when a program keeps memory it no longer needs. A loop can continue running while unused data accumulates. In JavaScript, null marks an intentional absence of value; it is not zero.",
    ko: "메모리 누수는 프로그램이 더 이상 필요하지 않은 메모리를 계속 점유하는 현상이다. 사용하지 않는 데이터가 쌓여도 반복문은 실행될 수 있다. JavaScript에서 null은 값의 의도적인 부재를 뜻하며 0과는 다르다."
  },
  {
    en: "An exception can be thrown explicitly, even when no external error has occurred. It interrupts the current execution path. Throwing an exception does not automatically roll back earlier changes.",
    ko: "외부 오류가 발생하지 않아도 예외를 명시적으로 던질 수 있다. 예외는 현재 실행 흐름을 중단한다. 예외를 발생시킨다고 해서 이전 변경 사항이 자동으로 되돌아가는 것은 아니다."
  },
  {
    en: "AbortController sends a cancellation signal to an operation that supports it. The operation can be interrupted before its result is available. Cancellation does not undo work that has already taken place.",
    ko: "AbortController는 취소를 지원하는 작업에 취소 신호를 보낸다. 결과가 나오기 전에 작업을 중단할 수 있다. 취소한다고 해서 이미 수행된 작업까지 되돌아가는 것은 아니다."
  },
  {
    en: "An offset is a displacement from a reference point. Repeated deviations can accumulate into drift. A position may change even when its destination is undefined.",
    ko: "offset은 기준점으로부터의 변위를 뜻한다. 작은 편차가 반복되면 누적 드리프트가 발생할 수 있다. 목적지가 undefined인 상태에서도 위치는 변할 수 있다."
  },
  {
    en: "Invalidation marks a previously valid value as no longer usable. Assigning null explicitly replaces the existing value with an absence of value.",
    ko: "무효화는 이전에 유효했던 값을 더 이상 사용할 수 없는 상태로 표시하는 것이다. null을 할당하면 기존 값을 명시적으로 값의 부재로 대체한다."
  },
  {
    en: "Concurrent operations can progress independently. Promise.allSettled waits for every promise to fulfill or reject; its result remains pending if even one never settles.",
    ko: "동시 실행되는 작업들은 독립적으로 진행될 수 있다. Promise.allSettled는 모든 Promise가 이행되거나 거부될 때까지 기다리며, 하나라도 완료되지 않으면 결과는 pending 상태로 남는다."
  },
  {
    en: "A snapshot preserves a state at a particular moment. It becomes stale when the underlying data changes. A delayed response can arrive after its validity window has expired.",
    ko: "스냅샷은 특정 시점의 상태를 보존한다. 원본 데이터가 변경되면 스냅샷은 최신 상태를 반영하지 못한다. 지연된 응답은 유효 기간이 지난 뒤 도착할 수 있다."
  }
];
