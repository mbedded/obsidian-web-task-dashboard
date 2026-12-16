import { test, expect, describe, vi } from "vitest";
import { TracksAdapter } from "./TracksAdapter";
import type { RequestUrlParam, RequestUrlResponsePromise } from "obsidian";
import { emptyRequest, realFetchRequest } from "./AdapterHelper.test";
import { DoNothingMessenger, NullLogger } from "../utils/TestUtils";

const TOKEN_LOCALHOST = btoa("mbedded:79907a25379561f41dbbfb87f388e3519ce9daf8"); // "bWJlZGRlZDo0MWRlOTZlYzkwYzZmMjhiY2Q1NWMyZjNhMDcwOTg1NjYxYzQ4ZjBm";
const EMPTY_TOKEN = "";
const BASE_ADDRESS = "http://localhost:8000";

function getInstance(token: string, doRequest: (request: RequestUrlParam | string) => RequestUrlResponsePromise) {
  return new TracksAdapter(BASE_ADDRESS, token, doRequest, DoNothingMessenger.instance, NullLogger.instance);
}

function requestWithXml(text: string): (request: RequestUrlParam | string) => RequestUrlResponsePromise {
  return () => Promise.resolve({
    status: 200,
    headers: {},
    arrayBuffer: new ArrayBuffer(0),
    json: null,
    text
  }) as unknown as RequestUrlResponsePromise;
}

describe("With empty token", () => {
  test("Instance can be created", () => {
    const sut = getInstance(EMPTY_TOKEN, emptyRequest)

    expect(sut).toBeTruthy();
  });

  test("Ping should return unauthenticated", {tags: ["integration"]}, async () => {
    const sut = getInstance(EMPTY_TOKEN, realFetchRequest);

    const result = await sut.ping();

    expect(result.isReachable).toBeTruthy();
    expect(result.isAuthenticated).toBeFalsy();
    expect(result.isOk()).toBeFalsy();
  })
})

describe("With valid token", () => {
  test("Instance can be created", () => {
    const sut = getInstance(TOKEN_LOCALHOST, realFetchRequest);

    expect(sut).toBeTruthy();
  })

  test("Ping should return authenticated", {tags: ["integration"]}, async () => {
    const sut = getInstance(TOKEN_LOCALHOST, realFetchRequest);

    const result = await sut.ping();

    expect(result.isReachable).toBeTruthy();
    expect(result.isAuthenticated).toBeTruthy();
    expect(result.isOk()).toBeTruthy();
  })

  test("Get contexts should return 3 items", {tags: ["integration"]}, async () => {
    const sut = getInstance(TOKEN_LOCALHOST, realFetchRequest);

    const result = await sut.getActiveContexts();

    expect(result).toHaveLength(3);
  });

  test("Get tasks should return 2 items", {tags: ["integration"]}, async () => {
    const sut = getInstance(TOKEN_LOCALHOST, realFetchRequest);

    const result = await sut.getActiveTasks(1);

    expect(result).toHaveLength(3);
  });
})

describe("Get active tasks", () => {
  test("Returns an empty list when there are no todos", async () => {
    const request = requestWithXml("<todos></todos>");
    const sut = getInstance(TOKEN_LOCALHOST, request);

    const result = await sut.getActiveTasks(1);

    expect(result).toEqual([]);
  });

  test("Returns a single todo", async () => {
    const request = requestWithXml("<todos><todo><id>11</id><context-id>2</context-id><description>One</description><notes>Details</notes></todo></todos>");
    const sut = getInstance(TOKEN_LOCALHOST, request);

    const result = await sut.getActiveTasks(2);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: 11, contextId: 2, title: "One", description: "Details" });
  });

  test("Returns multiple todos", async () => {
    const request = requestWithXml("<todos><todo><id>11</id><context-id>2</context-id><description>One</description><notes>Details</notes></todo><todo><id>12</id><context-id>2</context-id><description>Two</description><notes>More details</notes></todo></todos>");
    const sut = getInstance(TOKEN_LOCALHOST, request);

    const result = await sut.getActiveTasks(2);

    expect(result).toHaveLength(2);
    expect(result.map((task) => task.id)).toEqual([11, 12]);
  });
});

describe("Cache", () => {
  test("Get contexts should return cached items", async () => {
    // For test, we simply return a empty list.
    const fetchMock = vi.fn().mockReturnValue([]);
    const sut = getInstance(TOKEN_LOCALHOST, fetchMock);

    const result = await sut.getActiveContextsFromCache();
    expect(result).toEqual([]);

    // Execute additional calls
    for (let i = 0; i < 5; i++) {
      await sut.getActiveContextsFromCache();
    }

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("Reset cache causes new requests", async () =>{
    // For test, we simply return an empty list.
    const fetchMock = vi.fn().mockReturnValue([]);
    const sut = getInstance(TOKEN_LOCALHOST, fetchMock);

    const result = await sut.getActiveContextsFromCache();
    expect(result).toEqual([]);

    // Execute additional calls
    for (let i = 0; i < 5; i++) {
      sut.resetCache();
      await sut.getActiveContextsFromCache();
    }

    expect(fetchMock).toHaveBeenCalledTimes(6);
  });
});
