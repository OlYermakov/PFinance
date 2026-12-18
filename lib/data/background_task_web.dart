// A web page cannot ask for extra time; the browser usually lets a short
// write finish after the page is hidden.
Future<T> keepAlive<T>(Future<T> Function() work) => work();
