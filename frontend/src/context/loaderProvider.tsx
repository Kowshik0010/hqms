import { useState } from "react";
import { LoaderContext } from "./loaderContext";

export const LoaderProvider = ({ children }: any) => {
  const [loading, setLoading] = useState(false);

  const showLoader = () => setLoading(true);
  const hideLoader = () => setLoading(false);

  return (
    <LoaderContext.Provider value={{ showLoader, hideLoader }}>
      {children}

      {loading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/10 backdrop-blur-md">
          <div className="ecg-wrapper">
            <svg viewBox="0 0 500 80" className="ecg-svg" preserveAspectRatio="none">
              <path
                d="M0,40 L20,40 L30,20 L40,60 L50,40 L80,40 L100,15 L110,65 L120,40 L160,40 L180,30 L190,50 L200,40 L250,40 L270,25 L280,55 L290,40 L350,40 L370,35 L380,45 L390,40 L420,40 L430,20 L440,60 L450,40 L500,40"
                className="ecg-path"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
        </div>
      )}
    </LoaderContext.Provider>
  );
};