import { useState, useCallback } from "react";
import { API } from "../api/axios";
import { getErrorMessage } from "../utils/common";

export const useApi = () => {
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // GET
  const get = useCallback(async (url: string, params?: any) => {
    try {
      setLoading(true);
      setErrorMessage(null);

      const res = await API.get(url, { params });
      return res.data;
    } catch (err: any) {
      const msg = getErrorMessage(err);
      setErrorMessage(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // POST
  const post = useCallback(async (url: string, data: any) => {
    try {
      setLoading(true);
      setErrorMessage(null);

      const res = await API.post(url, data);
      return res.data;
    } catch (err: any) {
      const msg = getErrorMessage(err);
      setErrorMessage(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // PUT
  const put = useCallback(async (url: string, data: any) => {
    try {
      setLoading(true);
      setErrorMessage(null);

      const res = await API.put(url, data);
      return res.data;
    } catch (err: any) {
      const msg = getErrorMessage(err);
      setErrorMessage(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // DELETE
  const remove = useCallback(async (url: string) => {
    try {
      setLoading(true);
      setErrorMessage(null);

      const res = await API.delete(url);
      return res.data;
    } catch (err: any) {
      const msg = getErrorMessage(err);
      setErrorMessage(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // PATCH
  const patch = useCallback(async (url: string, data: any) => {
    try {
      setLoading(true);
      setErrorMessage(null);

      const res = await API.patch(url, data);
      return res.data;
    } catch (err: any) {
      const msg = getErrorMessage(err);
      setErrorMessage(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { get, post, put, patch, remove, loading, errorMessage };
};
