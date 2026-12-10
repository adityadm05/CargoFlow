using CargoFlow.Api.Entities;
using CargoFlow.Api.Services;

namespace CargoFlow.Api.Data;

public static class RouteCatalog
{
    public static double[][] Between(Port a, Port b)
    {
        double[][] west =
        [
            [72.95, 18.95],
            [65, 13],
            [55, 12],
            [47, 12],
            [43, 13],
            [40, 18],
            [36, 25],
            [32.5, 29.9],
            [32.3, 31.3],
            [25, 34],
            [15, 36],
            [5, 37],
            [-5.5, 36],
            [-10, 40],
            [-6, 48],
            [1, 51],
            [4.48, 51.92],
        ];
        if (a.Code == "INBOM" && b.Code == "NLRTM")
            return west;
        if (a.Code == "NLRTM" && b.Code == "INBOM")
            return west.Reverse().ToArray();
        if (a.Code == "INBOM" && b.Code == "SGSIN")
            return
            [
                [a.Longitude, a.Latitude],
                [72, 8],
                [80, 5],
                [90, 6],
                [98, 6],
                [103, 2],
                [b.Longitude, b.Latitude],
            ];
        if (a.Code == "SGSIN" && b.Code == "CNSHA")
            return
            [
                [a.Longitude, a.Latitude],
                [106, 5],
                [112, 10],
                [116, 18],
                [122, 25],
                [b.Longitude, b.Latitude],
            ];
        if (a.Code == "AEJEA" && b.Code == "INBOM")
            return
            [
                [a.Longitude, a.Latitude],
                [56.5, 26],
                [60, 23],
                [66, 20],
                [b.Longitude, b.Latitude],
            ];
        throw new OperationalException(
            400,
            "No simulated sea route is configured for these ports. Use Mumbai–Rotterdam, Mumbai–Singapore, Singapore–Shanghai or Jebel Ali–Mumbai."
        );
    }
}
